"""Materials: course lists, per-course lists, bookmarks, uploads, files, processing status."""

import json
import mimetypes
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse

from ..config import settings
from ..db import Db, get_db
from ..security import CurrentUser, current_user, current_user_or_query_token, require_student
from ..services import academic, ingestion, preview
from ..services.removal import delete_material
from ..services.notify import notify

router = APIRouter(tags=["materials"])

ALLOWED = {
    "document": {".pdf", ".doc", ".docx", ".ppt", ".pptx", ".txt", ".md"},
    "images": {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"},
    "handwritten": {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff", ".pdf"},
    "audio": {".mp3", ".m4a", ".wav", ".ogg", ".webm", ".aac"},
    "video": {".mp4", ".webm", ".mov", ".mkv"},
}

def normalize_kind(value: str) -> str:
    kind = value.strip().lower()
    if kind in {"text", "doc", "docx", "pdf", "ppt", "pptx"}:
        return "document"
    return {"image": "images", "voice": "audio"}.get(kind, kind)


def _file_type_for(kind: str, filename: str | None) -> str:
    """Upload kind + extension -> materials.file_type."""
    kind = normalize_kind(kind)
    if kind == "document":
        ext = Path(filename or "").suffix.lower()
        return "pdf" if ext == ".pdf" else "slides" if ext in (".ppt", ".pptx") else "document"
    if kind in {"images", "handwritten"}:
        return "pdf" if Path(filename or "").suffix.lower() == ".pdf" else "image"
    return kind


async def save_upload(material_id: int, files: list[UploadFile], kind: str) -> tuple[list[str], int, list[str]]:
    """Validate + store files under uploads/materials/<id>/. Returns (absolute paths, total bytes, relative paths)."""
    folder = settings.upload_dir / "materials" / str(material_id)
    folder.mkdir(parents=True, exist_ok=True)
    allowed = ALLOWED.get(kind, set())
    paths, rel, total = [], [], 0
    limit = settings.max_upload_mb * 1024 * 1024
    for f in files:
        ext = Path(f.filename or "").suffix.lower()
        if allowed and ext not in allowed:
            raise HTTPException(422, f"“{f.filename}” isn’t a supported {kind} file ({', '.join(sorted(allowed))}).")
        data = await f.read(limit - total + 1)
        if not data:
            raise HTTPException(422, "The selected file is empty.")
        total += len(data)
        if total > limit:
            raise HTTPException(413, f"Upload is larger than {settings.max_upload_mb} MB.")
        name = f"{uuid.uuid4().hex[:10]}{ext}"
        (folder / name).write_bytes(data)
        paths.append(str(folder / name))
        rel.append(f"materials/{material_id}/{name}")
    return paths, total, rel


def create_material(
    db: Db,
    *,
    title: str,
    file_type: str,
    uploaded_by: int,
    allocation_id: int | None,
    offered_id: int | None,
    visibility: str,
    original_filename: str | None,
) -> int:
    return db.insert(
        """
        INSERT INTO materials (allocation_id, offered_id, uploaded_by, title, file_type, file_url, visibility,
                               processing_status, processing_stage, progress_percent, original_filename)
        OUTPUT INSERTED.material_id
        VALUES (?, ?, ?, ?, ?, '[]', ?, 'pending', 'uploaded', 10, ?)
        """,
        allocation_id, offered_id, uploaded_by, title[:200], file_type, visibility, original_filename,
    )


# ----------------------------------------------------------------- student lists


@router.get("/students/me/materials/courses")
def material_courses(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    allocations = academic.student_allocations(db, user.id)
    last_course = db.scalar(
        "SELECT TOP 1 course_id FROM study_activity WHERE user_id = ? AND course_id IS NOT NULL ORDER BY created_at DESC", user.id
    )
    courses, total = [], 0
    for a in allocations:
        count = db.scalar(f"SELECT COUNT(*) FROM materials m WHERE {academic.STUDENT_VISIBLE_SQL}", a["allocation_id"], a["offered_id"], user.id)
        total += count
        courses.append(
            {
                "id": str(a["course_id"]),
                "abbreviation": academic.abbreviation(a["course_name"]),
                "title": a["course_name"],
                "teacher_name": a["tname"],
                "material_count": count,
                "icon": academic.course_icon(a["course_name"]),
                "last_opened": a["course_id"] == last_course,
            }
        )
    session = academic.active_session(db)
    return {"term": academic.term_label(session["start_date"]) if session else "", "total_materials": total, "courses": courses}


@router.get("/students/me/materials/courses/{course_id}")
def material_course(course_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = academic.student_allocation_for_course(db, user.id, course_id)
    return {
        "id": str(course_id),
        "abbreviation": academic.abbreviation(a["course_name"]),
        "title": a["course_name"],
        "term": academic.term_label(a["start_date"], a["session_name"]),
    }


@router.get("/students/me/materials/courses/{course_id}/items")
def material_items(
    course_id: int,
    scope: str = Query(pattern="^(teacher|student|mine|bookmarks)$"),
    q: str = "",
    offset: int = Query(0, ge=0),
    limit: int = Query(3, ge=1, le=50),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    a = academic.student_allocation_for_course(db, user.id, course_id)
    where = [academic.STUDENT_VISIBLE_SQL]
    params: list = [a["allocation_id"], a["offered_id"], user.id]
    if scope == "teacher":
        where.append("u.role = 'teacher'")
    elif scope == "student":
        where.append("u.role = 'student' AND m.uploaded_by <> ? AND m.visibility = 'public'")
        params.append(user.id)
    elif scope == "mine":
        where.append("m.uploaded_by = ?")
        params.append(user.id)
    else:
        where.append("EXISTS (SELECT 1 FROM bookmarks b WHERE b.user_id = ? AND b.material_id = m.material_id)")
        params.append(user.id)
    if q.strip():
        where.append("LOWER(m.title) LIKE ?")
        params.append(f"%{q.strip().lower()}%")

    clause = " AND ".join(f"({w})" for w in where)
    total = db.scalar(f"SELECT COUNT(*) FROM materials m LEFT JOIN users u ON u.user_id = m.uploaded_by WHERE {clause}", *params)
    rows = db.all(
        academic.MATERIAL_SELECT + f" WHERE {clause} ORDER BY m.upload_date DESC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY",
        *params, offset, limit,
    )
    marked = {r["material_id"] for r in db.all("SELECT material_id FROM bookmarks WHERE user_id = ?", user.id)}
    return {"total": total, "items": [academic.material_item(r, user.id, r["material_id"] in marked) for r in rows]}


# ----------------------------------------------------------------- bookmarks


@router.get("/students/me/bookmarks")
def list_bookmarks(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    rows = db.all(
        academic.MATERIAL_SELECT + " JOIN bookmarks b ON b.material_id = m.material_id WHERE b.user_id = ? ORDER BY b.created_at DESC",
        user.id,
    )
    return {"total": len(rows), "items": [academic.material_item(r, user.id, True) for r in rows]}


@router.put("/students/me/bookmarks/{material_id}")
def add_bookmark(material_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    if not academic.can_access_material(db, user, material_id):
        raise HTTPException(404, "Material not found.")
    db.execute(
        "IF NOT EXISTS (SELECT 1 FROM bookmarks WHERE user_id = ? AND material_id = ?) "
        "INSERT INTO bookmarks (user_id, material_id) VALUES (?, ?)",
        user.id, material_id, user.id, material_id,
    )
    return {}


@router.delete("/students/me/bookmarks/{material_id}")
def remove_bookmark(material_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    db.execute("DELETE FROM bookmarks WHERE user_id = ? AND material_id = ?", user.id, material_id)
    return {}


# ----------------------------------------------------------------- student upload


@router.post("/students/me/materials")
async def student_upload(
    type: str = Form(...),
    course_id: int = Form(...),
    title: str = Form(..., min_length=1, max_length=200),
    visibility: str = Form("private", pattern="^(private|public)$"),
    text: str = Form(""),
    week_no: int | None = Form(None, ge=1, le=30),
    file: list[UploadFile] = File(default=[]),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    kind = "text" if type.strip().lower() == "text" and not file else normalize_kind(type)
    if kind not in ("document", "images", "handwritten", "audio", "text"):
        raise HTTPException(422, "Unsupported material type.")
    if kind == "text" and not text.strip():
        raise HTTPException(422, "Add some text to upload.")
    if kind != "text" and not file:
        raise HTTPException(422, "Choose a file to upload.")

    a = academic.student_allocation_for_course(db, user.id, course_id)
    trusted = visibility == "public" and db.scalar(
        "SELECT COUNT(*) FROM upload_trust WHERE teacher_id = ? AND student_id = ?", a["teacher_id"], user.id
    )
    final_visibility = "private" if visibility == "private" else "public" if trusted else "pending_approval"

    material_id = create_material(
        db, title=title.strip(), file_type="text" if kind == "text" else _file_type_for(kind, file[0].filename),
        uploaded_by=user.id, allocation_id=a["allocation_id"], offered_id=a["offered_id"],
        visibility=final_visibility, original_filename=file[0].filename if file else f"{title}.md",
    )
    week_no = week_no or ingestion.week_from_title(title) or ingestion.week_from_title(file[0].filename if file else None)
    db.execute("UPDATE materials SET week_no = ? WHERE material_id = ?", week_no, material_id)
    try:
        if kind == "text":
            folder = settings.upload_dir / "materials" / str(material_id)
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "notes.md").write_text(text, encoding="utf-8")
            paths, size, rel = [], len(text.encode()), [f"materials/{material_id}/notes.md"]
        else:
            paths, size, rel = await save_upload(material_id, file, kind)
    except (HTTPException, OSError) as exc:
        detail = exc.detail if isinstance(exc, HTTPException) else "The server could not store the uploaded file."
        db.execute("UPDATE materials SET processing_status = 'failed', processing_stage = 'failed', error_message = ? WHERE material_id = ?", detail, material_id)
        db.commit()
        if isinstance(exc, HTTPException):
            raise
        raise HTTPException(500, detail) from exc
    db.execute(
        "UPDATE materials SET file_url = ?, file_size_bytes = ?, file_count = ? WHERE material_id = ?",
        json.dumps(rel), size, len(rel) if len(rel) > 1 else None, material_id,
    )

    if final_visibility == "pending_approval":
        notify(
            db, a["teacher_id"],
            title="Public sharing request",
            message=f"{user.name} asked to share “{title.strip()}” with {a['course_code']} · Section {a['section_name']}.",
            kind="review_request", action_type="review_upload", action_label="Review Upload",
            target_id=material_id, sender_id=user.id, allocation_id=a["allocation_id"],
        )
    db.commit()  # make the row visible to the background job
    ingestion.start_processing(material_id, paths, text if kind == "text" else None, week_no)
    return {"id": str(material_id), "status": "processing", "visibility": final_visibility}


# ----------------------------------------------------------------- shared: meta, file, status


def _require_access(db: Db, user: CurrentUser, material_id: int) -> dict:
    if not academic.can_access_material(db, user, material_id):
        raise HTTPException(404, "Material not found.")
    return db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", material_id)


@router.delete("/materials/{material_id}")
def delete_own_material(material_id: int, user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    row = db.one("SELECT uploaded_by, processing_status FROM materials WHERE material_id = ?", material_id)
    if not row:
        raise HTTPException(404, "Material not found.")
    if row["uploaded_by"] != user.id:
        raise HTTPException(403, "Only the uploader can delete this material.")
    if row["processing_status"] in ("pending", "processing"):
        raise HTTPException(409, "Wait for processing to finish before deleting this material.")
    delete_material(db, material_id)
    return {"ok": True}


@router.get("/materials/{material_id}")
def material_meta(material_id: int, user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    m = _require_access(db, user, material_id)
    course = academic.material_course(db, material_id)
    files = json.loads(db.scalar("SELECT file_url FROM materials WHERE material_id = ?", material_id) or "[]")
    if user.role == "student":
        db.execute(
            "INSERT INTO study_activity (user_id, course_id, material_id, activity, seconds) VALUES (?, ?, ?, 'open', 0)",
            user.id, course["course_id"] if course else None, material_id,
        )
    return {
        **academic.material_item(m, user.id),
        "course": {"id": str(course["course_id"]), "code": course["course_code"], "title": course["course_name"]} if course and course["course_id"] else None,
        "files": [
            {
                "index": i,
                "name": Path(f).name,
                "mime": mimetypes.guess_type(f)[0] or "application/octet-stream",
                "previewable": preview.needs_preview(f),  # Office file: open /preview instead
            }
            for i, f in enumerate(files)
        ],
        "original_filename": m["original_filename"],
        "size_bytes": m["file_size_bytes"],
        "status": m["processing_status"],
        "error": m["error_message"],
    }


@router.get("/materials/{material_id}/file")
def material_file(
    material_id: int,
    index: int = 0,
    view: bool = False,  # true: Office files come back as their in-app preview instead of a download
    user: CurrentUser = Depends(current_user_or_query_token),
    db: Db = Depends(get_db),
):
    _require_access(db, user, material_id)
    files = json.loads(db.scalar("SELECT file_url FROM materials WHERE material_id = ?", material_id) or "[]")
    if index < 0 or index >= len(files):
        raise HTTPException(404, "File not found.")
    path = (settings.upload_dir / files[index]).resolve()
    if settings.upload_dir.resolve() not in path.parents or not path.exists():
        raise HTTPException(404, "File not found.")
    if view and preview.needs_preview(path):
        target = preview.ensure_preview(path)
        if target:
            media = "application/pdf" if target.suffix == ".pdf" else "text/html; charset=utf-8"
            return FileResponse(target, media_type=media, content_disposition_type="inline")
    return FileResponse(path, media_type=mimetypes.guess_type(str(path))[0], filename=path.name, content_disposition_type="inline")


@router.get("/materials/{material_id}/preview")
def material_preview(
    material_id: int, index: int = 0, user: CurrentUser = Depends(current_user_or_query_token), db: Db = Depends(get_db)
):
    """Office files (.docx/.pptx/...) as PDF (or HTML fallback) so they open inside the app."""
    _require_access(db, user, material_id)
    files = json.loads(db.scalar("SELECT file_url FROM materials WHERE material_id = ?", material_id) or "[]")
    if index < 0 or index >= len(files):
        raise HTTPException(404, "File not found.")
    path = (settings.upload_dir / files[index]).resolve()
    if settings.upload_dir.resolve() not in path.parents or not path.exists():
        raise HTTPException(404, "File not found.")
    if not preview.needs_preview(path):
        raise HTTPException(422, "This file opens directly; no preview is needed.")
    target = preview.ensure_preview(path)
    if not target:
        raise HTTPException(500, "Couldn’t create a preview for this file. Use Download to open it.")
    media = "application/pdf" if target.suffix == ".pdf" else "text/html; charset=utf-8"
    return FileResponse(target, media_type=media, content_disposition_type="inline")


@router.get("/materials/{material_id}/status")
def material_status(material_id: int, user: CurrentUser = Depends(current_user), db: Db = Depends(get_db)):
    m = _require_access(db, user, material_id)
    topic = db.one("SELECT week_no, topic_name FROM topics WHERE topic_id = ?", m["topic_id"]) if m["topic_id"] else None
    return {
        "id": str(material_id),
        "title": m["title"],
        "subtitle": f"Wk {topic['week_no']:02d} ({topic['topic_name']})" if topic and topic["week_no"] else (m["original_filename"] or ""),
        "status": m["processing_status"],
        "stage": m["processing_stage"] or "uploaded",
        "progress_percent": m["progress_percent"] or 0,
        "size_bytes": m["file_size_bytes"],
        "total_pages": m["total_pages"],
        "word_count": m["word_count"],
        "file_type": m["file_type"],
        "error": m["error_message"] if m["processing_status"] == "failed" else None,
        "note": m["error_message"] if m["processing_status"] == "indexed" else None,
    }
