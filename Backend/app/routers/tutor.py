"""AI tutor: course-scoped RAG chat over the student's visible materials."""

import json
import logging
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse

from ..config import settings
from ..db import Db, get_db
from ..security import CurrentUser, current_user_or_query_token, require_student
from ..services import academic, ingestion, llm

router = APIRouter(tags=["tutor"])
log = logging.getLogger("curio.tutor")

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}
HISTORY_LIMIT = 40

TUTOR_SYSTEM = (
    "You are CurioCortex, a friendly university tutor. Answer using ONLY the course material excerpts provided. "
    "If the excerpts don't cover the question, say so briefly and suggest what to look for. "
    'Reply as JSON: {"heading": "short question-style title", "paragraph": "clear explanation in 2-5 sentences", '
    '"formula": {"expression": "...", "legend": "what each symbol means"} or null}'
)


def _course_for(db: Db, user: CurrentUser, course_id: str | None) -> dict:
    allocations = academic.student_allocations(db, user.id)
    if not allocations:
        raise HTTPException(404, "You are not enrolled in any course yet.")
    if course_id and course_id.isdigit():
        match = next((a for a in allocations if a["course_id"] == int(course_id)), None)
        if match:
            return match
    return allocations[0]


def _message_pair(row: dict, token_hint: str = "") -> list[dict]:
    attachments = []
    if row.get("attachment_url"):
        attachments.append({
            "id": f"att-{row['chat_id']}",
            "kind": row.get("attachment_kind") or "file",
            "url": f"/tutor/attachments/{row['chat_id']}",
            "name": row.get("attachment_name") or "attachment",
        })
    user_msg = {
        "id": f"u-{row['chat_id']}", "role": "user",
        "text": row["user_message"] if row["user_message"] and not row["user_message"].startswith("[attachment]") else None,
        "attachments": attachments, "blocks": [],
    }
    try:
        blocks = json.loads(row["ai_response"])
        if not isinstance(blocks, list):
            raise ValueError
    except (ValueError, TypeError):
        blocks = [{"type": "paragraph", "text": row["ai_response"]}]
    return [user_msg, {"id": f"a-{row['chat_id']}", "role": "assistant", "text": None, "attachments": [], "blocks": blocks}]


@router.get("/students/me/tutor")
def conversation(course_id: str | None = Query(default=None), user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    course = _course_for(db, user, course_id)
    rows = db.all(
        f"SELECT TOP {HISTORY_LIMIT} * FROM chat_history WHERE user_id = ? AND course_id = ? ORDER BY created_at DESC",
        user.id, course["course_id"],
    )
    messages = [m for r in reversed(rows) for m in _message_pair(r)]
    return {"course": {"id": str(course["course_id"]), "title": course["course_name"]}, "messages": messages}


@router.post("/students/me/tutor/messages")
async def send(
    course_id: str = Form(""),
    text: str = Form(""),
    files: list[UploadFile] = File(default=[]),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    course = _course_for(db, user, course_id)
    question = text.strip()

    # Attachments: images are read with OCR; other types aren't supported yet.
    attachment = None
    ocr_text = ""
    for f in files[:1]:
        ext = Path(f.filename or "").suffix.lower()
        if ext not in IMAGE_EXT:
            raise HTTPException(422, "For now the tutor accepts images (photos, screenshots, handwritten notes) and text.")
        data = await f.read()
        if len(data) > 15 * 1024 * 1024:
            raise HTTPException(413, "Images must be under 15 MB.")
        name = f"{uuid.uuid4().hex[:12]}{ext}"
        path = settings.upload_dir / "chat" / name
        path.write_bytes(data)
        attachment = {"url": f"chat/{name}", "name": f.filename, "kind": "image"}
        try:
            blocks = ingestion.extract_blocks(path)
            ocr_text = " ".join(b["text"] for b in blocks)[:3000]
        except Exception:  # noqa: BLE001
            log.exception("OCR failed for tutor attachment")
    if not question and not ocr_text:
        raise HTTPException(422, "Type a question or attach a readable image.")

    # Retrieval over the course materials the student can see.
    material_ids = academic.visible_material_ids(db, user.id, course["course_id"])
    query = " ".join(x for x in (question, ocr_text[:500]) if x)
    hits = []
    if material_ids:
        import vector_db  # Backend/vector_db.py

        hits = vector_db.search_materials(query, material_ids, top_k=5)
    context = "\n\n".join(
        f"[{h['metadata'].get('filename', '')} p.{h['metadata'].get('start_page') or '?'}] {h['content']}" for h in hits
    )
    prompt = (
        (f"Student question: {question}\n" if question else "Student question: Explain the attached image.\n")
        + (f"Text read from the student's attached image:\n{ocr_text}\n" if ocr_text else "")
        + f"\nCOURSE MATERIAL EXCERPTS:\n{context or '(no course material has been uploaded yet)'}"
    )
    data = llm.chat_json(TUTOR_SYSTEM, prompt, temperature=0.3)

    blocks = [
        {"type": "heading", "text": str(data.get("heading") or "Here’s what your material says")[:200]},
        {"type": "paragraph", "text": str(data.get("paragraph") or data.get("answer") or "").strip()[:4000]},
    ]
    formula = data.get("formula")
    if isinstance(formula, dict) and formula.get("expression"):
        blocks.append({"type": "formula", "expression": str(formula["expression"])[:300], "legend": str(formula.get("legend") or "")[:300]})

    top = hits[0] if hits else None
    material_id = top["metadata"]["material_id"] if top else None
    page = top["metadata"].get("start_page") if top else None
    if top:
        title = db.scalar("SELECT title FROM materials WHERE material_id = ?", material_id) or top["metadata"].get("filename")
        blocks.append({
            "type": "citation",
            "label": f"{title}" + (f" · p. {page}" if page else ""),
            "material_id": str(material_id),
            "page": page or None,
        })

    chunk_id = db.scalar(
        "SELECT chunk_id FROM document_chunks WHERE material_id = ? AND chunk_index = ?",
        material_id, top["metadata"].get("chunk_index"),
    ) if top else None
    chat_id = db.insert(
        "INSERT INTO chat_history (user_id, material_id, source_chunk_id, citation_page, user_message, ai_response, course_id, "
        "attachment_url, attachment_name, attachment_kind) OUTPUT INSERTED.chat_id VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        user.id, material_id, chunk_id, page or None, question or "[attachment]", json.dumps(blocks, ensure_ascii=False),
        course["course_id"], attachment["url"] if attachment else None, attachment["name"] if attachment else None,
        attachment["kind"] if attachment else None,
    )
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, material_id, activity, seconds) VALUES (?, ?, ?, 'tutor', 60)",
        user.id, course["course_id"], material_id,
    )
    row = db.one("SELECT * FROM chat_history WHERE chat_id = ?", chat_id)
    return {"messages": _message_pair(row)}


@router.get("/tutor/attachments/{chat_id}")
def attachment(chat_id: int, user: CurrentUser = Depends(current_user_or_query_token), db: Db = Depends(get_db)):
    row = db.one("SELECT attachment_url FROM chat_history WHERE chat_id = ? AND user_id = ?", chat_id, user.id)
    if not row or not row["attachment_url"]:
        raise HTTPException(404, "Attachment not found.")
    path = (settings.upload_dir / row["attachment_url"]).resolve()
    if settings.upload_dir.resolve() not in path.parents or not path.exists():
        raise HTTPException(404, "Attachment not found.")
    return FileResponse(path, content_disposition_type="inline")
