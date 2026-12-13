"""Student-facing endpoints: dashboard, profile, settings, search, course detail, study time."""

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..db import Db, get_db
from ..security import CurrentUser, require_student
from ..services import academic

router = APIRouter(tags=["student"])

MAX_RECENT_SEARCHES = 5


# ----------------------------------------------------------------- helpers


def study_minutes(db: Db, user_id: int, since: datetime | None = None) -> int:
    seconds = db.scalar(
        "SELECT COALESCE(SUM(seconds), 0) FROM study_activity WHERE user_id = ?"
        + (" AND created_at >= ?" if since else ""),
        *((user_id, since) if since else (user_id,)),
    )
    return round((seconds or 0) / 60)


# Learning activities that count towards the streak and the weekly "sessions":
# a finished quiz, a generated summary (material or exam summary) or a generated
# flashcard deck. Params: user_id x LEARNING_ACTIVITY_PARAMS. Columns: d (date), kind.
LEARNING_ACTIVITY_SQL = """
    SELECT CAST(finished_at AS DATE) AS d, 'quiz' AS kind, finished_at AS at
      FROM quiz_attempts   WHERE student_id = ? AND finished_at IS NOT NULL
    UNION ALL
    SELECT CAST(generated_at AS DATE), 'summary', generated_at
      FROM summaries       WHERE user_id = ?
    UNION ALL
    SELECT CAST(created_at AS DATE), 'flashcards', created_at
      FROM flashcard_decks WHERE user_id = ?
    UNION ALL
    SELECT CAST(generated_at AS DATE), 'summary', generated_at
      FROM exam_summaries  WHERE user_id = ?
"""
LEARNING_ACTIVITY_PARAMS = 4  # user_id is passed once per SELECT above


def streak_days(db: Db, user_id: int) -> int:
    """Consecutive days (ending today, or yesterday if nothing yet today) with at least
    one learning activity: a finished quiz, a summary or a flashcard deck."""
    days = db.all(f"SELECT DISTINCT d FROM ({LEARNING_ACTIVITY_SQL}) a", *[user_id] * LEARNING_ACTIVITY_PARAMS)
    active = {date.fromisoformat(str(r["d"])[:10]) for r in days}
    day = date.today() if date.today() in active else date.today() - timedelta(days=1)
    streak = 0
    while day in active:
        streak += 1
        day -= timedelta(days=1)
    return streak


def quiz_average(db: Db, user_id: int, course_id: int | None = None) -> float | None:
    sql = (
        "SELECT AVG(CAST(qa.total_score AS FLOAT) / NULLIF(q.total_questions, 0)) * 100 FROM quiz_attempts qa "
        "JOIN quizzes q ON q.quiz_id = qa.quiz_id WHERE qa.student_id = ? AND qa.finished_at IS NOT NULL"
    )
    value = db.scalar(sql + (" AND q.course_id = ?" if course_id else ""), *((user_id, course_id) if course_id else (user_id,)))
    return None if value is None else round(value)


def unread_count(db: Db, user_id: int) -> int:
    return db.scalar("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0", user_id) or 0


def _profile_courses(allocations: list[dict]) -> list[dict]:
    return [
        {
            "id": str(a["course_id"]),
            "code": a["course_code"],
            "title": a["course_name"],
            "short_title": None,
            "abbreviation": academic.abbreviation(a["course_name"]),
        }
        for a in allocations
    ]


# ----------------------------------------------------------------- dashboard


@router.get("/students/me/dashboard")
def dashboard(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    allocations = academic.student_allocations(db, user.id)
    session = academic.active_session(db)

    # Continue learning: the material most recently studied, else the newest one.
    material_ids = academic.visible_material_ids(db, user.id, indexed_only=False)
    continue_learning = None
    if material_ids:
        id_list = ",".join(str(i) for i in material_ids)
        last = db.one(
            f"SELECT TOP 1 material_id FROM study_activity WHERE user_id = ? AND material_id IN ({id_list}) ORDER BY created_at DESC",
            user.id,
        ) or db.one(f"SELECT TOP 1 material_id FROM materials WHERE material_id IN ({id_list}) ORDER BY upload_date DESC")
        if last:
            m = db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", last["material_id"])
            course = academic.material_course(db, m["material_id"])
            alloc = next((a for a in allocations if course and a["course_id"] == course["course_id"]), None)
            topic = db.one("SELECT topic_name FROM topics WHERE topic_id = ?", m["topic_id"]) if m["topic_id"] else None
            continue_learning = {
                "material_id": str(m["material_id"]),
                "course_title": course["course_name"] if course else "",
                "module_title": m["title"],
                "topic": topic["topic_name"] if topic else (course["course_code"] if course else ""),
                "progress_percent": academic.coverage_percent(db, alloc["course_id"], alloc["session_id"], alloc["allocation_id"])
                if alloc else 0,
            }

    recent = []
    if material_ids:
        id_list = ",".join(str(i) for i in material_ids)
        rows = db.all(academic.MATERIAL_SELECT + f" WHERE m.material_id IN ({id_list}) ORDER BY m.upload_date DESC "
                      "OFFSET 0 ROWS FETCH NEXT 5 ROWS ONLY")
        recent = [
            {
                "id": str(r["material_id"]),
                "title": r["title"],
                "type": academic.ui_material_type(r["file_type"]),
                "page_count": r["total_pages"],
                "duration_seconds": r["duration_seconds"],
                "updated_at": r["upload_date"],
            }
            for r in rows
        ]

    student = db.one("SELECT sname FROM students WHERE student_id = ?", user.id)
    avatar = db.scalar("SELECT avatar_url FROM users WHERE user_id = ?", user.id)
    week_ago = datetime.now() - timedelta(days=7)
    return {
        "student": {"id": str(user.id), "full_name": student["sname"], "avatar_url": avatar},
        "academic_week": academic.academic_week(session),
        "continue_learning": continue_learning,
        "stats": {"quiz_average_percent": quiz_average(db, user.id), "study_time_minutes": study_minutes(db, user.id, week_ago)},
        "recent_materials": recent,
        "unread_notifications": unread_count(db, user.id),
    }


# ----------------------------------------------------------------- profile


@router.get("/students/me")
def profile(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    s = db.one(
        "SELECT s.sname, s.roll_number, s.semester_no, s.section_name, d.dept_name, u.avatar_url "
        "FROM students s JOIN users u ON u.user_id = s.student_id "
        "LEFT JOIN departments d ON d.dept_id = s.dept_id WHERE s.student_id = ?",
        user.id,
    )
    allocations = academic.student_allocations(db, user.id)
    return {
        "id": str(user.id),
        "full_name": s["sname"],
        "arid_number": s["roll_number"],
        "avatar_url": s["avatar_url"],
        "program": s["dept_name"] or "",
        "semester": s["semester_no"],
        "section": s["section_name"],
        "stats": {
            "courses_count": len(allocations),
            "study_time_minutes": study_minutes(db, user.id),
            "streak_days": streak_days(db, user.id),
        },
        "courses": _profile_courses(allocations),
    }


# ----------------------------------------------------------------- settings


class SettingsPatch(BaseModel):
    theme: str | None = Field(default=None, pattern="^(system|light|dark)$")
    study_notifications: bool | None = None
    weekly_goal_hours: int | None = Field(default=None, ge=1, le=60)


def _settings(db: Db, user_id: int) -> dict:
    row = db.one("SELECT theme, study_notifications, weekly_goal_hours FROM user_settings WHERE user_id = ?", user_id)
    email = db.scalar("SELECT email FROM users WHERE user_id = ?", user_id)
    row = row or {"theme": "system", "study_notifications": True, "weekly_goal_hours": 5}
    return {"email": email, "theme": row["theme"], "study_notifications": bool(row["study_notifications"]),
            "weekly_goal_hours": row["weekly_goal_hours"]}


@router.get("/students/me/settings")
def get_settings(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    return _settings(db, user.id)


@router.patch("/students/me/settings")
def patch_settings(body: SettingsPatch, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    current = _settings(db, user.id)
    merged = {**current, **body.model_dump(exclude_none=True)}
    db.execute(
        """
        MERGE user_settings AS t USING (SELECT ? AS user_id) AS s ON t.user_id = s.user_id
        WHEN MATCHED THEN UPDATE SET theme = ?, study_notifications = ?, weekly_goal_hours = ?
        WHEN NOT MATCHED THEN INSERT (user_id, theme, study_notifications, weekly_goal_hours) VALUES (?, ?, ?, ?);
        """,
        user.id, merged["theme"], merged["study_notifications"], merged["weekly_goal_hours"],
        user.id, merged["theme"], merged["study_notifications"], merged["weekly_goal_hours"],
    )
    return _settings(db, user.id)


# ----------------------------------------------------------------- study time


class StudyTimeIn(BaseModel):
    seconds: int = Field(ge=1, le=4 * 3600)
    activity: str = Field(default="study", max_length=30)
    material_id: str | None = None
    course_id: str | None = None


@router.post("/students/me/study-time")
def add_study_time(body: StudyTimeIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    material_id = int(body.material_id) if body.material_id and body.material_id.isdigit() else None
    course_id = int(body.course_id) if body.course_id and body.course_id.isdigit() else None
    if material_id and not course_id:
        course = academic.material_course(db, material_id)
        course_id = course["course_id"] if course else None
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, material_id, activity, seconds) VALUES (?, ?, ?, ?, ?)",
        user.id, course_id, material_id, body.activity, body.seconds,
    )
    return {"ok": True}


# ----------------------------------------------------------------- search


class RecentIn(BaseModel):
    query: str = Field(min_length=1, max_length=200)


@router.get("/search")
def search(q: str = Query(min_length=1, max_length=200), user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    ids = academic.visible_material_ids(db, user.id, indexed_only=False)
    terms = q.lower().split()[:6]
    if not terms:
        return {"groups": []}
    id_list = ",".join(str(i) for i in ids) or "NULL"
    where = " AND ".join(["(LOWER(m.title) LIKE ? OR LOWER(c.course_name) LIKE ? OR LOWER(c.course_code) LIKE ?)"] * len(terms))
    params = [p for t in terms for p in (f"%{t}%",) * 3]
    rows = db.all(
        f"""
        SELECT m.material_id, m.title, m.file_type, c.course_code, c.course_name,
               COALESCE(t.tname, s.sname, 'You') AS uploader
        FROM materials m
        LEFT JOIN allocations a      ON a.allocation_id = m.allocation_id
        LEFT JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, a.offered_id)
        LEFT JOIN courses c          ON c.course_id = oc.course_id
        LEFT JOIN teachers t         ON t.teacher_id = m.uploaded_by
        LEFT JOIN students s         ON s.student_id = m.uploaded_by
        WHERE m.material_id IN ({id_list}) AND {where}
        ORDER BY m.upload_date DESC
        """,
        *params,
    )
    type_map = {"pdf": "pdf", "document": "pdf", "slides": "slides", "audio": "audio", "video": "video"}
    items = [
        {
            "id": str(r["material_id"]),
            "title": r["title"],
            "subtitle": f"{r['course_code']} · {r['uploader']}",
            "type": type_map.get(r["file_type"], "note"),
        }
        for r in rows
    ]
    def matches(*fields):
        text = " ".join(str(field or "") for field in fields).lower()
        return all(term in text for term in terms)

    courses, topics = {}, {}
    for allocation in academic.student_allocations(db, user.id):
        course_id = allocation["course_id"]
        title = allocation["course_name"]
        code = allocation["course_code"]
        course = {"course_id": course_id, "course_name": title, "course_code": code}
        if matches(code, title):
            courses[course_id] = {**course, "title": title, "subtitle": code}
        for topic in db.all(
            f"""SELECT tp.topic_id, tp.topic_name,
                       (SELECT TOP 1 m.material_id FROM materials m
                        WHERE m.material_id IN ({id_list}) AND (
                            m.topic_id = tp.topic_id OR EXISTS (
                                SELECT 1 FROM document_chunks dc
                                WHERE dc.material_id = m.material_id AND dc.topic_id = tp.topic_id
                            )
                        ) ORDER BY m.upload_date DESC, m.material_id DESC) AS material_id
                FROM topics tp
                WHERE tp.course_id = ? AND tp.session_id = ?
                AND (EXISTS (SELECT 1 FROM covered_topics ct WHERE ct.topic_id = tp.topic_id AND ct.allocation_id = ?)
                  OR EXISTS (SELECT 1 FROM materials m WHERE m.topic_id = tp.topic_id AND m.material_id IN ({id_list}))
                  OR EXISTS (SELECT 1 FROM document_chunks dc WHERE dc.topic_id = tp.topic_id AND dc.material_id IN ({id_list})))""",
            course_id, allocation["session_id"], allocation["allocation_id"],
        ):
            if matches(topic["topic_name"], code, title):
                topics[topic["topic_id"]] = {
                    **course, "title": topic["topic_name"], "subtitle": title,
                    "material_id": topic["material_id"],
                }
    return {"groups": [
        {"id": key, "label": label, "total": len(results), "items": results}
        for key, label, results in (
            ("topics", "Topics", list(topics.values())),
            ("materials", "Materials", items),
            ("courses", "Courses", list(courses.values())),
        ) if results
    ]}


@router.get("/students/me/recent-searches")
def recent_searches(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    rows = db.all(
        "SELECT TOP (?) query_text, MAX(searched_at) AS searched_at FROM recent_searches WHERE user_id = ? "
        "GROUP BY query_text ORDER BY MAX(searched_at) DESC",
        MAX_RECENT_SEARCHES, user.id,
    )
    return [{"query": r["query_text"], "searched_at": r["searched_at"]} for r in rows]


@router.post("/students/me/recent-searches")
def add_recent_search(body: RecentIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    db.execute("DELETE FROM recent_searches WHERE user_id = ? AND LOWER(query_text) = LOWER(?)", user.id, body.query.strip())
    db.execute("INSERT INTO recent_searches (user_id, query_text) VALUES (?, ?)", user.id, body.query.strip())
    return {"ok": True}


@router.delete("/students/me/recent-searches")
def clear_recent_searches(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    db.execute("DELETE FROM recent_searches WHERE user_id = ?", user.id)
    return {"ok": True}


# ----------------------------------------------------------------- course detail


@router.get("/students/me/courses/{course_id}")
def course_detail(course_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    alloc = academic.student_allocation_for_course(db, user.id, course_id)
    session = {"start_date": alloc["start_date"], "end_date": alloc["end_date"], "session_name": alloc["session_name"]}
    modules = academic.build_modules(
        academic.course_topics(db, course_id, alloc["session_id"]), academic.covered_topic_ids(db, alloc["allocation_id"])
    )
    today = date.today()

    # Material per week module (first teacher material linked to the week topic).
    week_material = {
        r["topic_id"]: r
        for r in db.all(
            f"SELECT m.material_id, m.title, m.topic_id FROM materials m WHERE m.topic_id IS NOT NULL AND {academic.STUDENT_VISIBLE_SQL} "
            "ORDER BY m.upload_date",
            alloc["allocation_id"], alloc["offered_id"], user.id,
        )
    }

    current = next((m for m in modules if not m["covered"]), None)
    out_modules = []
    for m in modules:
        material = week_material.get(m["topic_id"])
        code = material["title"] if material else f"{alloc['course_code']}-Wk-{m['week_no']}-{m['topic_name']}"
        starts = academic.week_start_date(session, m["week_no"])
        status = "covered" if m["covered"] else "current" if current and m["topic_id"] == current["topic_id"] else "locked"
        if status == "locked" and starts and starts <= today:
            status = "current" if not any(x["status"] == "current" for x in out_modules) else "locked"
        out_modules.append(
            {
                "id": str(m["topic_id"]),
                "code": code,
                "status": status,
                "lesson_count": max(1, len(m["children"])),
                "starts_at": starts.isoformat() if status == "locked" and starts else None,
                "material_id": str(material["material_id"]) if material else None,
            }
        )

    current_module = None
    if current:
        material = week_material.get(current["topic_id"])
        next_child = next((c for c in current["children"] if c not in current["taught_children"]), None)
        current_module = {
            "id": str(current["topic_id"]),
            "code": material["title"] if material else f"{alloc['course_code']}-Wk-{current['week_no']}",
            "title": current["topic_name"],
            "progress_percent": current["progress"],
            "next_lesson": {
                "id": str(next_child["topic_id"]) if next_child else str(current["topic_id"]),
                "title": next_child["topic_name"] if next_child else current["topic_name"],
                "material_id": str(material["material_id"]) if material else None,
            },
        }

    return {
        "id": str(course_id),
        "code": alloc["course_code"],
        "title": alloc["course_name"],
        "abbreviation": academic.abbreviation(alloc["course_name"]),
        "teacher": {"name": alloc["tname"]},
        "section": alloc["section_name"],
        "current_module": current_module,
        "modules": out_modules,
    }
