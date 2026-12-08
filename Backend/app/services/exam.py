"""
Exam preparation: which weeks an exam covers, and which topics every teacher of
a course has taught ("common topics").

Exam windows
  * Defaults: mid-term exam ("mids") weeks 1-8, final exam ("finals") weeks 9-16.
  * Any teacher of the course can change the weeks of either exam for the
    semester (table exam_settings, one row per course + session + exam). The
    exam is common to every section, so the change applies to all teachers
    and students of the course. Ranges may overlap (e.g. a comprehensive final).
  * The exam shown first follows the current week: up to the mid-term's last
    week -> mids, after it -> finals.

Common topics
  A course can be taught by several teachers (one per section, across
  departments). Every teacher marks what they have taught in the Topic Tracker
  (covered_topics, per section). A topic is *common* when EVERY teacher of the
  course has marked it taught in at least one of their sections. A topic is a
  sub-topic of a week lecture, or the lecture itself if it has no sub-topics.
  Exam summaries and quizzes are generated only from common topics, so they
  fit every section's exam.
"""

from ..db import Db
from . import academic

DEFAULT_WEEKS = {"mids": (1, 8), "finals": (9, 16)}
EXAM_LABELS = {"mids": "Mid-term exam", "finals": "Final exam"}
MAX_WEEK = 20


# ----------------------------------------------------------------- exam window


def max_week(session: dict | None) -> int:
    """Highest week a teacher can pick: the semester length (at least 16)."""
    week = academic.academic_week(session)
    return min(MAX_WEEK, max(16, week["total"] if week else 16))


def saved_weeks(db: Db, course_id: int, session_id: int) -> dict:
    """{exam: {from_week, to_week, updated_by}} for the exams a teacher has changed."""
    rows = db.all(
        """
        SELECT es.exam_type, es.from_week, es.to_week, COALESCE(t.tname, ad.aname, u.email) AS updated_by
        FROM exam_settings es
        LEFT JOIN users u    ON u.user_id = es.updated_by
        LEFT JOIN teachers t ON t.teacher_id = es.updated_by
        LEFT JOIN admins ad  ON ad.admin_id = es.updated_by
        WHERE es.course_id = ? AND es.session_id = ?
        """,
        course_id, session_id,
    )
    return {r["exam_type"]: r for r in rows}


def exam_window(session: dict | None, exam: str | None = None, db: Db | None = None, course_id: int | None = None) -> dict:
    """{exam, label, default_exam, from_week, to_week, custom, updated_by, current_week, total_weeks, max_week}.

    With db + course_id, the weeks a teacher saved for that course are used;
    otherwise the defaults (1-8 / 9-16)."""
    week = academic.academic_week(session) or {"current": 1, "total": 16}
    saved = saved_weeks(db, course_id, session["session_id"]) if db is not None and course_id and session else {}
    weeks = {e: (saved[e]["from_week"], saved[e]["to_week"]) if e in saved else DEFAULT_WEEKS[e] for e in EXAM_LABELS}
    default = "mids" if week["current"] <= weeks["mids"][1] else "finals"
    exam = exam if exam in EXAM_LABELS else default
    first, last = weeks[exam]
    return {
        "exam": exam, "label": EXAM_LABELS[exam], "default_exam": default,
        "from_week": first, "to_week": last,
        "custom": exam in saved, "updated_by": saved[exam]["updated_by"] if exam in saved else None,
        "default_from_week": DEFAULT_WEEKS[exam][0], "default_to_week": DEFAULT_WEEKS[exam][1],
        "current_week": week["current"], "total_weeks": week["total"], "max_week": max_week(session),
    }


def set_weeks(db: Db, course_id: int, session_id: int, exam: str, from_week: int, to_week: int, user_id: int) -> None:
    """Save the weeks of one exam for the course (all sections). Defaults -> row removed."""
    db.execute("DELETE FROM exam_settings WHERE course_id = ? AND session_id = ? AND exam_type = ?", course_id, session_id, exam)
    if (from_week, to_week) != DEFAULT_WEEKS[exam]:
        db.execute(
            "INSERT INTO exam_settings (course_id, session_id, exam_type, from_week, to_week, updated_by) VALUES (?, ?, ?, ?, ?, ?)",
            course_id, session_id, exam, from_week, to_week, user_id,
        )


# ----------------------------------------------------------------- teachers of a course


def course_sections(db: Db, course_id: int, session_id: int) -> list[dict]:
    """Every section (allocation) of the course in this session, across departments."""
    return db.all(
        """
        SELECT a.allocation_id, a.section_name, a.teacher_id, t.tname, oc.offered_id, oc.semester, d.dept_name
        FROM allocations a
        JOIN offered_courses oc ON oc.offered_id = a.offered_id
        JOIN teachers t         ON t.teacher_id = a.teacher_id
        LEFT JOIN departments d ON d.dept_id = oc.dept_id
        WHERE oc.course_id = ? AND oc.session_id = ?
        ORDER BY t.tname, d.dept_name, a.section_name
        """,
        course_id, session_id,
    )


def course_teachers(db: Db, course_id: int, session_id: int) -> list[dict]:
    teachers: dict[int, dict] = {}
    for s in course_sections(db, course_id, session_id):
        t = teachers.setdefault(s["teacher_id"], {"id": s["teacher_id"], "name": s["tname"], "allocation_ids": [], "sections": []})
        t["allocation_ids"].append(s["allocation_id"])
        t["sections"].append(f"{s['dept_name'] or ''} {s['section_name']}".strip())
    return list(teachers.values())


# ----------------------------------------------------------------- coverage


def coverage(db: Db, course_id: int, session_id: int, window: dict) -> dict:
    """Lectures in the exam window with, for every topic, which teachers taught it.

    Returns {
      teachers: [{id, name, sections, taught_count}],
      lectures: [{id, week_no, title, status: common|partial|none, topics: [{id, title, common, taught_by}], ...}],
      common_unit_ids: topic ids that are common (sub-topics, or lectures without sub-topics),
      full_lecture_ids: lectures whose every topic is common,
      lecture_ids_with_common: lectures with at least one common topic,
    }
    """
    teachers = course_teachers(db, course_id, session_id)
    allocation_teacher = {a: t["id"] for t in teachers for a in t["allocation_ids"]}
    taught: dict[int, set[int]] = {}  # topic_id -> teacher ids
    if allocation_teacher:
        marks = ",".join("?" * len(allocation_teacher))
        for r in db.all(
            f"SELECT topic_id, allocation_id FROM covered_topics WHERE is_taught = 1 AND allocation_id IN ({marks})",
            *allocation_teacher.keys(),
        ):
            taught.setdefault(r["topic_id"], set()).add(allocation_teacher[r["allocation_id"]])

    names = {t["id"]: t["name"] for t in teachers}
    all_teachers = set(names)

    def unit(topic: dict) -> dict:
        by = taught.get(topic["topic_id"], set())
        return {
            "id": topic["topic_id"], "title": topic["topic_name"],
            "common": bool(all_teachers) and all_teachers <= by,
            "taught_by": [names[i] for i in sorted(by) if i in names],
        }

    topics = [t for t in academic.course_topics(db, course_id, session_id) if window["from_week"] <= t["week_no"] <= window["to_week"]]
    lectures, common_units, full, with_common = [], [], [], []
    for p in (t for t in topics if t["parent_topic_id"] is None):
        children = [unit(c) for c in topics if c["parent_topic_id"] == p["topic_id"]]
        units = children or [unit(p)]
        common = [u for u in units if u["common"]]
        status = "common" if len(common) == len(units) else "partial" if common else "none"
        common_units += [u["id"] for u in common]
        if common:
            with_common.append(p["topic_id"])
        if status == "common":
            full.append(p["topic_id"])
        lectures.append({
            "id": p["topic_id"], "week_no": p["week_no"], "title": p["topic_name"], "status": status,
            "common_count": len(common), "topic_count": len(units),
            "taught_by": unit(p)["taught_by"] if not children else sorted({n for u in children for n in u["taught_by"]}),
            "topics": children,
        })

    for t in teachers:
        t["taught_count"] = sum(1 for tid, by in taught.items() if t["id"] in by)
    return {
        "teachers": teachers, "lectures": lectures, "common_unit_ids": common_units,
        "full_lecture_ids": full, "lecture_ids_with_common": with_common,
    }


def coverage_payload(cov: dict) -> dict:
    """JSON shape shared by the student, teacher and admin exam screens."""
    return {
        "teachers": [
            {"id": str(t["id"]), "name": t["name"], "sections": t["sections"], "taught_count": t["taught_count"]}
            for t in cov["teachers"]
        ],
        "lectures": [
            {
                "id": str(l["id"]), "week_no": l["week_no"], "title": l["title"], "status": l["status"],
                "common_count": l["common_count"], "topic_count": l["topic_count"], "taught_by": l["taught_by"],
                "topics": [{"id": str(t["id"]), "title": t["title"], "common": t["common"], "taught_by": t["taught_by"]} for t in l["topics"]],
            }
            for l in cov["lectures"]
        ],
        "common_topics_count": len(cov["common_unit_ids"]),
    }


def common_topic_names(db: Db, cov: dict) -> list[str]:
    ids = cov["common_unit_ids"]
    if not ids:
        return []
    marks = ",".join("?" * len(ids))
    return [r["topic_name"] for r in db.all(f"SELECT topic_name FROM topics WHERE topic_id IN ({marks}) ORDER BY week_no, topic_id", *ids)]


# ----------------------------------------------------------------- materials


def common_material_ids(db: Db, course_id: int, session_id: int, cov: dict) -> list[int]:
    """Indexed, public teacher uploads (from any teacher of the course) linked to a
    lecture that has at least one common topic."""
    lecture_ids = cov["lecture_ids_with_common"]
    if not lecture_ids:
        return []
    marks = ",".join("?" * len(lecture_ids))
    rows = db.all(
        f"""
        SELECT m.material_id FROM materials m
        JOIN users u ON u.user_id = m.uploaded_by AND u.role = 'teacher'
        LEFT JOIN allocations a ON a.allocation_id = m.allocation_id
        JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, a.offered_id)
        WHERE oc.course_id = ? AND oc.session_id = ? AND m.visibility = 'public'
          AND m.processing_status = 'indexed' AND m.topic_id IN ({marks})
        ORDER BY m.upload_date
        """,
        course_id, session_id, *lecture_ids,
    )
    return [r["material_id"] for r in rows]


def common_chunks(db: Db, material_ids: list[int], cov: dict) -> list[dict]:
    """Chunks of the common materials that belong to common topics."""
    if not material_ids:
        return []
    ids = ",".join(str(int(i)) for i in material_ids)
    units = cov["common_unit_ids"] or [0]
    full = cov["full_lecture_ids"] or [0]
    return db.all(
        f"""
        SELECT dc.chunk_text AS text, dc.page_number AS page, dc.section_heading AS heading, dc.material_id
        FROM document_chunks dc JOIN materials m ON m.material_id = dc.material_id
        WHERE dc.material_id IN ({ids})
          AND (dc.topic_id IN ({','.join('?' * len(units))})
               OR (dc.topic_id IS NULL AND m.topic_id IN ({','.join('?' * len(full))})))
        ORDER BY m.topic_id, dc.material_id, dc.chunk_index
        """,
        *units, *full,
    )


def student_can_see_exam_material(db: Db, student_id: int, material_id: int) -> bool:
    """Students may open another teacher's lecture material when it covers a common
    topic of a course they are enrolled in (for either exam)."""
    course = academic.material_course(db, material_id)
    if not course or not course["course_id"]:
        return False
    if not any(a["course_id"] == course["course_id"] and a["session_id"] == course["session_id"]
               for a in academic.student_allocations(db, student_id)):
        return False
    session = db.one("SELECT session_id, session_name, start_date, end_date FROM sessions WHERE session_id = ?", course["session_id"])
    for exam in EXAM_LABELS:
        cov = coverage(db, course["course_id"], course["session_id"], exam_window(session, exam, db, course["course_id"]))
        if material_id in common_material_ids(db, course["course_id"], course["session_id"], cov):
            return True
    return False
