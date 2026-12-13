"""Teacher endpoints: dashboard, profile, topic tracker, uploads, student upload reviews,
exam coverage (topics every teacher of a course has taught) and section rosters."""

import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field

from ..db import Db, get_db
from ..security import CurrentUser, require_teacher
from ..services import academic, exam, ingestion
from ..services.removal import delete_material
from ..services.notify import notify
from .materials import _file_type_for, normalize_kind, create_material, save_upload

router = APIRouter(prefix="/teachers/me", tags=["teacher"])


def _teacher(db: Db, teacher_id: int) -> dict:
    row = db.one(
        """
        SELECT t.tname, t.employee_id, t.designation, d.dept_name, u.email, u.contact_email, u.phone, u.bio, u.avatar_url
        FROM teachers t JOIN users u ON u.user_id = t.teacher_id LEFT JOIN departments d ON d.dept_id = t.dept_id
        WHERE t.teacher_id = ?
        """,
        teacher_id,
    )
    if not row:
        raise HTTPException(404, "Teacher profile not found.")
    return row


def _grouped_courses(db: Db, teacher_id: int) -> list[dict]:
    """Allocations grouped by offered course, with per-section taught %."""
    courses: dict[int, dict] = {}
    for a in academic.teacher_allocations(db, teacher_id):
        c = courses.setdefault(a["offered_id"], {
            "offered_id": str(a["offered_id"]), "course_id": str(a["course_id"]), "code": a["course_code"],
            "name": a["course_name"], "abbreviation": academic.abbreviation(a["course_name"]),
            "semester": a["semester"], "department": a["dept_name"], "sections": [],
        })
        c["sections"].append({
            "allocation_id": str(a["allocation_id"]), "section": a["section_name"],
            "taught_percent": academic.coverage_percent(db, a["course_id"], a["session_id"], a["allocation_id"]),
            "students": db.scalar("SELECT COUNT(*) FROM enrollments WHERE allocation_id = ?", a["allocation_id"]),
        })
    return list(courses.values())


# ----------------------------------------------------------------- dashboard + profile


@router.get("/dashboard")
def dashboard(user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    t = _teacher(db, user.id)
    courses = _grouped_courses(db, user.id)
    session = academic.active_session(db)
    materials = db.scalar("SELECT COUNT(*) FROM materials WHERE uploaded_by = ?", user.id)
    pending = db.scalar(
        "SELECT COUNT(*) FROM materials m JOIN allocations a ON a.allocation_id = m.allocation_id "
        "WHERE a.teacher_id = ? AND m.visibility = 'pending_approval'",
        user.id,
    )
    return {
        "teacher": {"id": str(user.id), "name": t["tname"]},
        "term": academic.term_label(session["start_date"]) if session else "",
        "courses_count": len(courses),
        "allocations_count": sum(len(c["sections"]) for c in courses),
        "materials_count": materials,
        "pending_reviews": pending,
        "unread_notifications": db.scalar("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0", user.id),
        "courses": courses,
    }


@router.get("/profile")
def profile(user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    t = _teacher(db, user.id)
    courses = _grouped_courses(db, user.id)
    session = academic.active_session(db)
    return {
        "id": str(user.id),
        "full_name": t["tname"],
        "employee_id": t["employee_id"],
        "designation": t["designation"] or "",
        "department": t["dept_name"] or "",
        "email": t["email"],
        "contact_email": t["contact_email"] or t["email"],
        "phone": t["phone"] or "",
        "bio": t["bio"] or "",
        "avatar_url": t["avatar_url"],
        "term": academic.term_label(session["start_date"]) if session else "",
        "courses_count": len(courses),
        "sections_count": sum(len(c["sections"]) for c in courses),
        "courses": courses,
    }


class ProfilePatch(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    contact_email: str = Field(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$", max_length=150)
    phone: str = Field(default="", max_length=30)
    bio: str = Field(default="", max_length=240)


@router.patch("/profile")
def update_profile(body: ProfilePatch, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    db.execute("UPDATE teachers SET tname = ? WHERE teacher_id = ?", body.full_name.strip(), user.id)
    db.execute(
        "UPDATE users SET contact_email = ?, phone = ?, bio = ? WHERE user_id = ?",
        body.contact_email.strip(), body.phone.strip() or None, body.bio.strip() or None, user.id,
    )
    return profile(user, db)


# ----------------------------------------------------------------- topic tracker


@router.get("/tracker")
def tracker(allocation_id: int | None = Query(default=None), user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    allocations = academic.teacher_allocations(db, user.id)
    if not allocations:
        return {"allocations": [], "allocation": None, "weeks": []}
    a = academic.teacher_allocation(db, user.id, allocation_id) if allocation_id is not None else allocations[0]
    modules = academic.build_modules(academic.course_topics(db, a["course_id"], a["session_id"]), academic.covered_topic_ids(db, a["allocation_id"]))
    week_material = {r["topic_id"]: r["title"] for r in db.all(
        "SELECT topic_id, title FROM materials WHERE topic_id IS NOT NULL AND (allocation_id = ? OR (allocation_id IS NULL AND offered_id = ?)) "
        "AND uploaded_by IN (SELECT teacher_id FROM teachers)",
        a["allocation_id"], a["offered_id"],
    )}
    return {
        "allocations": [
            {"id": str(x["allocation_id"]), "label": f"{x['course_code']} · {academic.abbreviation(x['course_name'])} · Section {x['section_name']}"}
            for x in allocations
        ],
        "allocation": {"id": str(a["allocation_id"]), "course_id": str(a["course_id"]), "offered_id": str(a["offered_id"]),
                       "code": a["course_code"], "name": a["course_name"], "section": a["section_name"]},
        "taught_percent": academic.module_coverage_percent(modules),
        "weeks": [
            {
                "topic_id": str(m["topic_id"]),
                "week_no": m["week_no"],
                "name": m["topic_name"],
                "material_title": week_material.get(m["topic_id"]),
                "taught": m["covered"],
                "progress_percent": m["progress"],
                "topics": [{"topic_id": str(c["topic_id"]), "name": c["topic_name"], "taught": c in m["taught_children"]} for c in m["children"]],
            }
            for m in modules
        ],
    }


class TaughtIn(BaseModel):
    taught: bool


@router.put("/allocations/{allocation_id}/topics/{topic_id}")
def set_taught(allocation_id: int, topic_id: int, body: TaughtIn, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    a = academic.teacher_allocation(db, user.id, allocation_id)
    topic = db.one("SELECT topic_id, parent_topic_id FROM topics WHERE topic_id = ? AND course_id = ? AND session_id = ? AND week_no > 0",
                   topic_id, a["course_id"], a["session_id"])
    if not topic:
        raise HTTPException(404, "Topic not found.")
    # Serialize changes within an allocation so a week toggle and a child
    # toggle cannot race when updating the stored parent status.
    db.scalar("SELECT allocation_id FROM allocations WITH (UPDLOCK, HOLDLOCK) WHERE allocation_id = ?", allocation_id)

    def save_status(tid: int, taught: bool) -> None:
        db.execute(
            """
            MERGE covered_topics WITH (HOLDLOCK) AS t USING (SELECT ? AS topic_id, ? AS allocation_id) AS s
              ON t.topic_id = s.topic_id AND t.allocation_id = s.allocation_id
            WHEN MATCHED THEN UPDATE SET is_taught = ?, covered_at = SYSDATETIME()
            WHEN NOT MATCHED THEN INSERT (topic_id, allocation_id, is_taught) VALUES (?, ?, ?);
            """,
            tid, allocation_id, taught, tid, allocation_id, taught,
        )

    parent_id = topic["parent_topic_id"]
    week_id = parent_id or topic_id
    children = db.all(
        "SELECT topic_id FROM topics WHERE parent_topic_id = ? AND course_id = ? AND session_id = ? AND week_no > 0 ORDER BY topic_id",
        week_id, a["course_id"], a["session_id"],
    )
    save_status(topic_id, body.taught)
    if parent_id is None:
        for child in children:
            save_status(child["topic_id"], body.taught)
    elif children:
        covered = academic.covered_topic_ids(db, allocation_id)
        save_status(parent_id, all(child["topic_id"] in covered for child in children))
    return {"ok": True}


# ----------------------------------------------------------------- uploads


@router.post("/materials")
async def upload(
    offered_id: int = Form(...),
    allocation_id: str = Form(""),  # empty = all sections (broadcast)
    week_no: int | None = Form(default=None),
    title: str = Form(""),
    type: str = Form("document"),
    file: list[UploadFile] = File(...),
    user: CurrentUser = Depends(require_teacher),
    db: Db = Depends(get_db),
):
    allocations = [a for a in academic.teacher_allocations(db, user.id) if a["offered_id"] == offered_id]
    if not allocations:
        raise HTTPException(403, "You don't teach this course.")
    target_alloc = None
    if allocation_id:
        target_alloc = next((a for a in allocations if str(a["allocation_id"]) == allocation_id), None)
        if not target_alloc:
            raise HTTPException(403, "You don't teach this section.")
    kind = normalize_kind(type)
    if kind not in ("document", "images", "handwritten", "audio", "video"):
        raise HTTPException(422, "Unsupported material type.")

    name = title.strip() or (file[0].filename or "Lecture material").rsplit(".", 1)[0]
    # The Topic Tracker is organised by week, so every lecture upload needs one.
    week_no = week_no or ingestion.week_from_title(name) or ingestion.week_from_title(file[0].filename)
    if not week_no:
        raise HTTPException(422, "Choose the week this material belongs to, so it appears in the Topic Tracker.")
    material_id = create_material(
        db, title=name, file_type=_file_type_for(kind, file[0].filename or ""), uploaded_by=user.id,
        allocation_id=target_alloc["allocation_id"] if target_alloc else None, offered_id=offered_id,
        visibility="public", original_filename=file[0].filename,
    )
    paths, size, rel = await save_upload(material_id, file, kind)
    db.execute(
        "UPDATE materials SET file_url = ?, file_size_bytes = ?, file_count = ? WHERE material_id = ?",
        json.dumps(rel), size, len(rel) if len(rel) > 1 else None, material_id,
    )
    db.commit()
    ingestion.start_processing(material_id, paths, None, week_no)
    return {"id": str(material_id), "status": "processing"}


@router.get("/materials")
def my_uploads(user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    """The teacher's own uploads with course, section and week."""
    rows = db.all(
        academic.MATERIAL_SELECT.replace(
            "FROM materials m",
            ", tp.week_no AS topic_week_no, c.course_code, c.course_name, al.section_name, COALESCE(m.offered_id, al.offered_id) AS course_offered_id FROM materials m",
        )
        + """
        LEFT JOIN topics tp          ON tp.topic_id = m.topic_id
        LEFT JOIN allocations al     ON al.allocation_id = m.allocation_id
        LEFT JOIN offered_courses oc ON oc.offered_id = COALESCE(m.offered_id, al.offered_id)
        LEFT JOIN courses c          ON c.course_id = oc.course_id
        WHERE m.uploaded_by = ? ORDER BY m.upload_date DESC
        """,
        user.id,
    )
    return {
        "total": len(rows),
        "items": [
            {
                **academic.material_item(r, user.id),
                "week_no": r["week_no"] or r["topic_week_no"] or None,
                "course": {"code": r["course_code"], "name": r["course_name"]} if r["course_code"] else None,
                "section": r["section_name"] or "All sections",
                "allocation_id": r["allocation_id"],
                "offered_id": r["course_offered_id"],
                "processing_stage": r["processing_stage"],
                "progress_percent": r["progress_percent"],
                "error": r["error_message"] if r["processing_status"] == "failed" else None,
            }
            for r in rows
        ],
    }


@router.delete("/materials/{material_id}")
def delete_upload(material_id: int, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    """Delete one of the teacher's own uploads (file, chunks and embeddings)."""
    m = db.one("SELECT material_id, processing_status FROM materials WHERE material_id = ? AND uploaded_by = ?", material_id, user.id)
    if not m:
        raise HTTPException(404, "Material not found.")
    if m["processing_status"] == "processing":
        raise HTTPException(409, "This material is still being processed. Try again when it's finished.")
    delete_material(db, material_id)
    return {"ok": True}


# ----------------------------------------------------------------- student upload review


@router.get("/upload-requests")
def upload_requests(user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    rows = db.all(
        academic.MATERIAL_SELECT
        + " JOIN allocations al ON al.allocation_id = m.allocation_id WHERE al.teacher_id = ? AND m.visibility = 'pending_approval' "
        "ORDER BY m.upload_date DESC",
        user.id,
    )
    return {"total": len(rows), "items": [academic.material_item(r, user.id) for r in rows]}


def _request(db: Db, teacher_id: int, material_id: int) -> dict:
    row = db.one(
        """
        SELECT m.material_id, m.title, m.file_type, m.file_size_bytes, m.original_filename, m.visibility, m.uploaded_by,
               m.review_feedback, s.sname, s.roll_number, a.allocation_id, a.section_name, oc.semester, c.course_name, c.course_code
        FROM materials m
        JOIN students s         ON s.student_id = m.uploaded_by
        JOIN allocations a      ON a.allocation_id = m.allocation_id
        JOIN offered_courses oc ON oc.offered_id = a.offered_id
        JOIN courses c          ON c.course_id = oc.course_id
        WHERE m.material_id = ? AND a.teacher_id = ?
        """,
        material_id, teacher_id,
    )
    if not row:
        raise HTTPException(404, "Upload request not found.")
    return row


@router.get("/upload-requests/{material_id}")
def upload_request(material_id: int, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    r = _request(db, user.id, material_id)
    t = _teacher(db, user.id)
    return {
        "id": str(r["material_id"]),
        "student": {"id": str(r["uploaded_by"]), "name": r["sname"], "arid_number": r["roll_number"]},
        "reviewer": t["tname"],
        "title": r["title"],
        "course": {"code": r["course_code"], "name": r["course_name"], "semester": r["semester"], "section": r["section_name"]},
        "file": {"name": r["original_filename"], "type": academic.ui_material_type(r["file_type"]), "size_bytes": r["file_size_bytes"]},
        "status": {"pending_approval": "pending", "public": "approved", "private": "declined"}.get(r["visibility"], r["visibility"]),
        "feedback": r["review_feedback"],
    }


class ReviewIn(BaseModel):
    decision: str = Field(pattern="^(approve|decline)$")
    feedback: str = Field(default="", max_length=1000)
    scope: str = Field(default="once", pattern="^(once|always)$")


@router.post("/upload-requests/{material_id}/review")
def review_upload(material_id: int, body: ReviewIn, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    r = _request(db, user.id, material_id)
    if body.decision == "decline" and not body.feedback.strip():
        raise HTTPException(422, "Add a note so the student knows why it was declined.")
    approved = body.decision == "approve"
    db.execute(
        "UPDATE materials SET visibility = ?, reviewed_by = ?, review_feedback = ?, reviewed_at = SYSDATETIME() WHERE material_id = ?",
        "public" if approved else "private", user.id, body.feedback.strip() or None, material_id,
    )
    if approved and body.scope == "always":
        db.execute(
            "IF NOT EXISTS (SELECT 1 FROM upload_trust WHERE teacher_id = ? AND student_id = ?) "
            "INSERT INTO upload_trust (teacher_id, student_id) VALUES (?, ?)",
            user.id, r["uploaded_by"], user.id, r["uploaded_by"],
        )
    notify(
        db, r["uploaded_by"],
        title="Upload approved" if approved else "Upload kept private",
        message=(f"“{r['title']}” is now shared with your class." if approved
                 else f"“{r['title']}” stays private. Note from your teacher: {body.feedback.strip()}"),
        kind="review_result", action_type="open_material", action_label="View Material", target_id=material_id,
        sender_id=user.id, allocation_id=r["allocation_id"],
    )
    return {"ok": True, "status": "approved" if approved else "declined"}


# ----------------------------------------------------------------- exam coverage


@router.get("/exam-coverage")
def exam_coverage(
    course_id: int | None = Query(default=None),
    exam_type: str | None = Query(default=None, alias="exam", pattern="^(mids|finals)$"),
    user: CurrentUser = Depends(require_teacher),
    db: Db = Depends(get_db),
):
    """Which topics of the exam weeks every teacher of the course has taught.
    Students' exam summaries and quizzes use only these common topics."""
    allocations = academic.teacher_allocations(db, user.id)
    if not allocations:
        return {"courses": [], "course": None}
    courses: dict[int, dict] = {}
    for a in allocations:
        courses.setdefault(a["course_id"], a)
    a = courses.get(course_id) or next(iter(courses.values()))
    session = db.one("SELECT session_id, session_name, start_date, end_date FROM sessions WHERE session_id = ?", a["session_id"])
    window = exam.exam_window(session, exam_type, db, a["course_id"])
    cov = exam.coverage(db, a["course_id"], a["session_id"], window)
    return {
        "courses": [{"id": str(c["course_id"]), "code": c["course_code"], "title": c["course_name"]} for c in courses.values()],
        "course": {"id": str(a["course_id"]), "code": a["course_code"], "title": a["course_name"]},
        "me": str(user.id),
        **window,
        **exam.coverage_payload(cov),
    }


MAX_EXAM_WEEK = exam.MAX_WEEK


class ExamWeeksIn(BaseModel):
    course_id: int
    exam: str = Field(pattern="^(mids|finals)$")
    from_week: int = Field(ge=1, le=MAX_EXAM_WEEK)
    to_week: int = Field(ge=1, le=MAX_EXAM_WEEK)


@router.put("/exam-weeks")
def set_exam_weeks(body: ExamWeeksIn, user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    """Change which weeks an exam covers for the whole course (every section and
    teacher). Setting the default weeks again (1-8 / 9-16) removes the change."""
    a = next((x for x in academic.teacher_allocations(db, user.id) if x["course_id"] == body.course_id), None)
    if not a:
        raise HTTPException(403, "You don't teach this course.")
    session = db.one("SELECT session_id, session_name, start_date, end_date FROM sessions WHERE session_id = ?", a["session_id"])
    last = exam.max_week(session)
    if body.from_week > body.to_week:
        raise HTTPException(422, "The first week must be before the last week.")
    if body.to_week > last:
        raise HTTPException(422, f"This semester has {last} weeks.")
    exam.set_weeks(db, a["course_id"], a["session_id"], body.exam, body.from_week, body.to_week, user.id)
    return exam.exam_window(session, body.exam, db, a["course_id"])


# ----------------------------------------------------------------- students (roster)


@router.get("/students")
def students(allocation_id: int | None = Query(default=None), user: CurrentUser = Depends(require_teacher), db: Db = Depends(get_db)):
    """Students of one of the teacher's sections with their quiz performance in that course."""
    allocations = academic.teacher_allocations(db, user.id)
    if not allocations:
        return {"allocations": [], "allocation": None, "students": []}
    a = next((x for x in allocations if x["allocation_id"] == allocation_id), allocations[0])
    rows = db.all(
        """
        SELECT s.student_id, s.sname, s.roll_number, u.last_login_at,
               (SELECT AVG(CAST(qa.total_score AS FLOAT) / NULLIF(q.total_questions, 0)) * 100
                  FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id
                 WHERE qa.student_id = s.student_id AND q.course_id = ? AND qa.finished_at IS NOT NULL) AS quiz_avg,
               (SELECT COUNT(*) FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id
                 WHERE qa.student_id = s.student_id AND q.course_id = ? AND qa.finished_at IS NOT NULL) AS quizzes,
               (SELECT MAX(created_at) FROM study_activity sa WHERE sa.user_id = s.student_id AND sa.course_id = ?) AS last_active
        FROM enrollments e
        JOIN students s ON s.student_id = e.student_id
        JOIN users u    ON u.user_id = s.student_id
        WHERE e.allocation_id = ?
        ORDER BY s.roll_number
        """,
        a["course_id"], a["course_id"], a["course_id"], a["allocation_id"],
    )
    weak = {}
    for r in db.all(
        "SELECT sp.student_id, t.topic_name FROM student_progress sp JOIN topics t ON t.topic_id = sp.topic_id "
        "JOIN enrollments e ON e.student_id = sp.student_id AND e.allocation_id = ? WHERE sp.course_id = ? AND sp.is_weak_point = 1",
        a["allocation_id"], a["course_id"],
    ):
        weak.setdefault(r["student_id"], []).append(r["topic_name"])
    return {
        "allocations": [
            {"id": str(x["allocation_id"]), "label": f"{x['course_code']} · {academic.abbreviation(x['course_name'])} · Section {x['section_name']}"}
            for x in allocations
        ],
        "allocation": {"id": str(a["allocation_id"]), "code": a["course_code"], "name": a["course_name"], "section": a["section_name"]},
        "students": [
            {
                "id": str(r["student_id"]), "name": r["sname"], "roll_number": r["roll_number"],
                "quiz_average_percent": None if r["quiz_avg"] is None else round(r["quiz_avg"]),
                "quizzes_taken": r["quizzes"], "weak_topics": weak.get(r["student_id"], [])[:5],
                "last_active_at": r["last_active"] or r["last_login_at"],
            }
            for r in rows
        ],
    }
