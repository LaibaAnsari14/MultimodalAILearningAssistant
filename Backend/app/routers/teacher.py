"""Teacher endpoints: dashboard, profile, topic tracker, uploads, student upload reviews."""

import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field

from ..db import Db, get_db
from ..security import CurrentUser, require_teacher
from ..services import academic, ingestion
from ..services.notify import notify
from .materials import _file_type_for, create_material, save_upload

router = APIRouter(prefix="/teachers/me", tags=["teacher"])


def _teacher(db: Db, teacher_id: int) -> dict:
    return db.one(
        """
        SELECT t.tname, t.employee_id, t.designation, d.dept_name, u.email, u.contact_email, u.phone, u.bio, u.avatar_url
        FROM teachers t JOIN users u ON u.user_id = t.teacher_id LEFT JOIN departments d ON d.dept_id = t.dept_id
        WHERE t.teacher_id = ?
        """,
        teacher_id,
    )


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
    a = next((x for x in allocations if x["allocation_id"] == allocation_id), allocations[0])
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
    topic = db.one("SELECT topic_id, parent_topic_id FROM topics WHERE topic_id = ? AND course_id = ?", topic_id, a["course_id"])
    if not topic:
        raise HTTPException(404, "Topic not found.")
    # A week (parent) toggle applies to all its sub-topics.
    ids = [topic_id] + [r["topic_id"] for r in db.all("SELECT topic_id FROM topics WHERE parent_topic_id = ?", topic_id)]
    for tid in ids:
        db.execute(
            """
            MERGE covered_topics AS t USING (SELECT ? AS topic_id, ? AS allocation_id) AS s
              ON t.topic_id = s.topic_id AND t.allocation_id = s.allocation_id
            WHEN MATCHED THEN UPDATE SET is_taught = ?, covered_at = SYSDATETIME()
            WHEN NOT MATCHED THEN INSERT (topic_id, allocation_id, is_taught) VALUES (?, ?, ?);
            """,
            tid, allocation_id, body.taught, tid, allocation_id, body.taught,
        )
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
    kind = {"pdf": "document", "image": "images", "voice": "audio"}.get(type, type)
    if kind not in ("document", "images", "handwritten", "audio", "video"):
        raise HTTPException(422, "Unsupported material type.")

    name = title.strip() or (file[0].filename or "Lecture material").rsplit(".", 1)[0]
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
    rows = db.all(academic.MATERIAL_SELECT + " WHERE m.uploaded_by = ? ORDER BY m.upload_date DESC", user.id)
    return {"total": len(rows), "items": [academic.material_item(r, user.id) for r in rows]}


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
