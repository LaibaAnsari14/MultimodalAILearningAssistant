"""
Academic context shared by routers: sessions/terms, enrolments, allocations,
material visibility and topic coverage.

Visibility rules
  * Teacher uploads are public to the section they target (allocation_id), or
    to every section of the offered course when allocation_id is NULL.
  * Student uploads belong to the student's allocation and are visible to
    classmates only once `public` (approved by the teacher).
  * Everyone always sees their own uploads.
  * AI search (tutor, topic quizzes, exam prep) uses teacher uploads only by
    default. A student upload is searched only when the student picks it, and a
    private upload can only ever be picked by the student who uploaded it.
"""

from datetime import date, datetime, timedelta
import re

from fastapi import HTTPException

from ..db import Db

# ----------------------------------------------------------------- labels


def term_label(start: str | date | None, fallback: str = "") -> str:
    """'2026-08-31' -> 'Fall 2026'."""
    if not start:
        return fallback
    d = date.fromisoformat(str(start)[:10])
    season = "Spring" if d.month <= 5 else "Summer" if d.month <= 7 else "Fall"
    return f"{season} {d.year}"


def abbreviation(name: str) -> str:
    """'Artificial Neural Networks & Deep Learning' -> 'ANN&DL', 'Machine Learning' -> 'ML'."""
    explicit = re.search(r"\(([^)]+)\)\s*$", name or "")
    if explicit:
        return explicit.group(1)
    words = re.findall(r"[A-Za-z&]+", name or "")
    stop = {"and", "of", "the", "for", "in", "to"}
    letters = "".join("&" if w == "&" else w[0].upper() for w in words if w.lower() not in stop)
    return letters or (name or "")[:4].upper()


def course_icon(name: str) -> str:
    n = (name or "").lower()
    if any(k in n for k in ("neural", "learning", "intelligence", "ai")):
        return "brain"
    if "language" in n:
        return "language"
    if any(k in n for k in ("program", "software", "code", "data structure")):
        return "code"
    if any(k in n for k in ("interaction", "graphics", "vision", "design")):
        return "monitor"
    return "book"


# ----------------------------------------------------------------- sessions


SESSION_COLUMNS = "session_id, session_name, start_date, end_date, teaching_end_date, finals_start_date, finals_end_date"
DEFAULT_TEACHING_WEEKS = 16


def active_session(db: Db) -> dict | None:
    return db.one(f"SELECT TOP 1 {SESSION_COLUMNS} FROM sessions WHERE is_active = 1 ORDER BY start_date DESC")


def get_session(db: Db, session_id: int) -> dict | None:
    return db.one(f"SELECT {SESSION_COLUMNS} FROM sessions WHERE session_id = ?", session_id)


def _day(value) -> date | None:
    return date.fromisoformat(str(value)[:10]) if value else None


def semester_calendar(session: dict | None) -> dict | None:
    """Teaching weeks of a session plus its final-exam period.

    Classes run from start_date to teaching_end_date (Fall 2026: 31 Aug - 25 Dec,
    which is 17 weeks; week 17 is 21 - 25 Dec), then final exams (26 - 31 Dec).
    Without a teaching end date the end date (or 16 weeks) is used.
    Weeks start on the semester's first day; the last week ends on the last day of classes."""
    if not session or not session.get("start_date"):
        return None
    start = _day(session["start_date"])
    last = _day(session.get("teaching_end_date")) or _day(session.get("end_date")) or start + timedelta(weeks=DEFAULT_TEACHING_WEEKS, days=-1)
    total = max(1, -(-((last - start).days + 1) // 7))
    weeks = []
    for n in range(1, total + 1):
        first = start + timedelta(weeks=n - 1)
        end = min(first + timedelta(days=6), last)
        weeks.append({
            "week_no": n, "start": first.isoformat(), "end": end.isoformat(),
            "label": f"Week {n} ({first.day} {first:%b} – {end.day} {end:%b})",
        })
    finals_start = _day(session.get("finals_start_date"))
    finals_end = _day(session.get("finals_end_date"))
    return {
        "start": start.isoformat(), "teaching_end": last.isoformat(), "total": total, "weeks": weeks,
        "finals": {"start": finals_start.isoformat(), "end": (finals_end or finals_start).isoformat()} if finals_start else None,
    }


def academic_week(session: dict | None, today: date | None = None) -> dict | None:
    cal = semester_calendar(session)
    if not cal:
        return None
    today = today or date.today()
    start = _day(cal["start"])
    current = min(cal["total"], max(1, (today - start).days // 7 + 1))
    finals = cal["finals"]
    in_finals = bool(finals) and _day(finals["start"]) <= today <= _day(finals["end"])
    return {"current": current, "total": cal["total"], "term": term_label(session["start_date"], session["session_name"]),
            "in_finals": in_finals}


def week_start_date(session: dict | None, week_no: int) -> date | None:
    if not session or not session.get("start_date"):
        return None
    return date.fromisoformat(session["start_date"][:10]) + timedelta(weeks=max(0, week_no - 1))


# ----------------------------------------------------------------- students

STUDENT_ALLOCATIONS_SQL = """
    SELECT a.allocation_id, a.section_name, oc.offered_id, oc.semester, oc.session_id,
           c.course_id, c.course_code, c.course_name,
           t.teacher_id, t.tname, ss.session_name, ss.start_date, ss.end_date
    FROM enrollments e
    JOIN allocations a      ON a.allocation_id = e.allocation_id
    JOIN offered_courses oc ON oc.offered_id = a.offered_id
    JOIN courses c          ON c.course_id = oc.course_id
    JOIN teachers t         ON t.teacher_id = a.teacher_id
    JOIN sessions ss        ON ss.session_id = oc.session_id
    WHERE e.student_id = ?
"""


def student_allocations(db: Db, student_id: int) -> list[dict]:
    return db.all(STUDENT_ALLOCATIONS_SQL + " ORDER BY c.course_name", student_id)


def student_allocation_for_course(db: Db, student_id: int, course_id: int) -> dict:
    row = db.one(STUDENT_ALLOCATIONS_SQL + " AND c.course_id = ?", student_id, course_id)
    if not row:
        raise HTTPException(404, "You are not enrolled in this course.")
    return row


# ----------------------------------------------------------------- teachers

TEACHER_ALLOCATIONS_SQL = """
    SELECT a.allocation_id, a.section_name, oc.offered_id, oc.semester, oc.session_id, oc.dept_id,
           c.course_id, c.course_code, c.course_name, d.dept_name, ss.start_date, ss.end_date, ss.session_name
    FROM allocations a
    JOIN offered_courses oc ON oc.offered_id = a.offered_id
    JOIN courses c          ON c.course_id = oc.course_id
    JOIN departments d      ON d.dept_id = oc.dept_id
    JOIN sessions ss        ON ss.session_id = oc.session_id
    WHERE a.teacher_id = ?
"""


def teacher_allocations(db: Db, teacher_id: int) -> list[dict]:
    return db.all(TEACHER_ALLOCATIONS_SQL + " ORDER BY c.course_code, a.section_name", teacher_id)


def teacher_allocation(db: Db, teacher_id: int, allocation_id: int) -> dict:
    row = db.one(TEACHER_ALLOCATIONS_SQL + " AND a.allocation_id = ?", teacher_id, allocation_id)
    if not row:
        raise HTTPException(404, "Allocation not found.")
    return row


# ----------------------------------------------------------------- materials

# Materials a student can see in one allocation. Params: allocation_id, offered_id, user_id
STUDENT_VISIBLE_SQL = """
    (m.allocation_id = ? OR (m.allocation_id IS NULL AND m.offered_id = ?))
    AND (m.visibility = 'public' OR m.uploaded_by = ?)
"""

MATERIAL_SELECT = """
    SELECT m.material_id, m.title, m.file_type, m.visibility, m.processing_status, m.processing_stage,
           m.progress_percent, m.total_pages, m.file_count, m.duration_seconds, m.word_count,
           m.file_size_bytes, m.original_filename, m.upload_date, m.uploaded_by, m.allocation_id,
           m.offered_id, m.topic_id, m.week_no, m.error_message, m.review_feedback,
           u.role AS uploader_role, COALESCE(s.sname, t.tname, u.email) AS uploader_name
    FROM materials m
    LEFT JOIN users u    ON u.user_id = m.uploaded_by
    LEFT JOIN students s ON s.student_id = m.uploaded_by
    LEFT JOIN teachers t ON t.teacher_id = m.uploaded_by
"""


def material_course(db: Db, material_id: int) -> dict | None:
    """Course/offering a material belongs to."""
    return db.one(
        """
        SELECT m.material_id, COALESCE(m.offered_id, a.offered_id) AS offered_id, m.allocation_id,
               c.course_id, c.course_code, c.course_name, oc.session_id
        FROM materials m
        LEFT JOIN allocations a      ON a.allocation_id = m.allocation_id
        LEFT JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, a.offered_id)
        LEFT JOIN courses c          ON c.course_id = oc.course_id
        WHERE m.material_id = ?
        """,
        material_id,
    )


def can_access_material(db: Db, user, material_id: int) -> bool:
    m = db.one("SELECT material_id, allocation_id, offered_id, visibility, uploaded_by FROM materials WHERE material_id = ?", material_id)
    if not m:
        return False
    if m["uploaded_by"] == user.id:
        return True
    if user.role == "teacher":
        return bool(
            db.scalar(
                """
                SELECT COUNT(*) FROM allocations a
                WHERE a.teacher_id = ? AND (a.allocation_id = ? OR a.offered_id = ?
                      OR a.offered_id = (SELECT offered_id FROM allocations WHERE allocation_id = ?))
                """,
                user.id, m["allocation_id"], m["offered_id"], m["allocation_id"],
            )
        )
    if user.role == "student":
        if m["visibility"] != "public":
            return False
        in_section = bool(
            db.scalar(
                """
                SELECT COUNT(*) FROM enrollments e JOIN allocations a ON a.allocation_id = e.allocation_id
                WHERE e.student_id = ? AND (a.allocation_id = ? OR (? IS NULL AND a.offered_id = ?))
                """,
                user.id, m["allocation_id"], m["allocation_id"], m["offered_id"],
            )
        )
        if in_section:
            return True
        # Exam preparation: another teacher's lecture on a topic every teacher has taught.
        from . import exam

        return exam.student_can_see_exam_material(db, user.id, material_id)
    return user.role == "admin"


TEACHER_UPLOAD_SQL = "EXISTS (SELECT 1 FROM users tu WHERE tu.user_id = m.uploaded_by AND tu.role = 'teacher')"
STUDENT_UPLOAD_SQL = "EXISTS (SELECT 1 FROM users su WHERE su.user_id = m.uploaded_by AND su.role = 'student')"


def visible_material_ids(
    db: Db, student_id: int, course_id: int | None = None, indexed_only: bool = True, teacher_only: bool = False
) -> list[int]:
    """Materials a student can see. teacher_only keeps just teacher uploads: student uploads
    (public or private) are left out of AI search unless the student picks them."""
    ids: list[int] = []
    for a in student_allocations(db, student_id):
        if course_id and a["course_id"] != course_id:
            continue
        rows = db.all(
            f"SELECT m.material_id FROM materials m WHERE {STUDENT_VISIBLE_SQL}"
            + (" AND m.processing_status = 'indexed'" if indexed_only else "")
            + (f" AND {TEACHER_UPLOAD_SQL}" if teacher_only else ""),
            a["allocation_id"], a["offered_id"], student_id,
        )
        ids += [r["material_id"] for r in rows]
    return ids


def student_upload_options(db: Db, student_id: int, course_id: int, weeks: tuple[int, int] | None = None) -> list[dict]:
    """Student uploads a student may add to AI search for a course: their own uploads
    (private ones only ever for themselves) and classmates' approved public uploads.
    weeks=(from, to) keeps only uploads of those weeks."""
    out: list[dict] = []
    for a in student_allocations(db, student_id):
        if a["course_id"] != course_id:
            continue
        week_sql = " AND m.week_no BETWEEN ? AND ?" if weeks else ""
        rows = db.all(
            MATERIAL_SELECT
            + f" WHERE {STUDENT_VISIBLE_SQL} AND {STUDENT_UPLOAD_SQL} AND m.processing_status = 'indexed'{week_sql}"
            " ORDER BY m.week_no, m.upload_date DESC",
            a["allocation_id"], a["offered_id"], student_id, *(weeks or ()),
        )
        out += rows
    return out


def ui_material_type(file_type: str) -> str:
    """DB file_type -> frontend icon/label key."""
    return {"image": "images", "document": "pdf"}.get(file_type, file_type)


def uploader_payload(row: dict, me: int) -> dict:
    if row.get("uploaded_by") == me:
        return {"name": "Me", "role": "me"}
    return {"name": row.get("uploader_name") or "", "role": "teacher" if row.get("uploader_role") == "teacher" else "student"}


def material_item(row: dict, me: int, bookmarked: bool = False) -> dict:
    """Material row -> API item shape used by lists."""
    return {
        "id": str(row["material_id"]),
        "title": row["title"],
        "type": ui_material_type(row["file_type"]),
        "uploader": uploader_payload(row, me),
        "page_count": row.get("total_pages"),
        "file_count": row.get("file_count"),
        "duration_seconds": row.get("duration_seconds"),
        "uploaded_at": row.get("upload_date"),
        "bookmarked": bookmarked,
        "visibility": row.get("visibility"),
        "processing_status": row.get("processing_status"),
        "week_no": row.get("week_no"),
    }


# ----------------------------------------------------------------- topics / coverage


def course_topics(db: Db, course_id: int, session_id: int) -> list[dict]:
    return db.all(
        "SELECT topic_id, parent_topic_id, week_no, topic_name FROM topics "
        "WHERE course_id = ? AND session_id = ? ORDER BY week_no, parent_topic_id, topic_id",
        course_id, session_id,
    )


def covered_topic_ids(db: Db, allocation_id: int) -> set[int]:
    rows = db.all("SELECT topic_id FROM covered_topics WHERE allocation_id = ? AND is_taught = 1", allocation_id)
    return {r["topic_id"] for r in rows}


def build_modules(topics: list[dict], covered: set[int]) -> list[dict]:
    """Group topics into week modules: parent (week) + children (sub-topics)."""
    parents = [t for t in topics if t["parent_topic_id"] is None]
    modules = []
    for p in parents:
        children = [t for t in topics if t["parent_topic_id"] == p["topic_id"]]
        taught_children = [c for c in children if c["topic_id"] in covered]
        if children:
            done = len(taught_children) == len(children)
            progress = round(100 * len(taught_children) / len(children))
        else:
            done = p["topic_id"] in covered
            progress = 100 if done else 0
        modules.append({**p, "children": children, "taught_children": taught_children, "covered": done, "progress": progress})
    return modules


def coverage_percent(db: Db, course_id: int, session_id: int, allocation_id: int) -> int:
    modules = build_modules(course_topics(db, course_id, session_id), covered_topic_ids(db, allocation_id))
    units = sum(max(1, len(m["children"])) for m in modules)
    if not units:
        return 0
    done = sum(len(m["taught_children"]) if m["children"] else (1 if m["covered"] else 0) for m in modules)
    return round(100 * done / units)


def now_iso() -> str:
    return datetime.now().isoformat()
