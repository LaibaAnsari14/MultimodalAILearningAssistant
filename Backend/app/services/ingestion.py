"""
Material processing pipeline (runs in the background after an upload).

  uploaded (10%) -> extracting (35%, Docling text + OCR) -> analyzing (65%,
  headings -> topics) -> indexing (85%, embeddings -> ChromaDB + document_chunks)
  -> indexed (100%)

Progress is written to materials.processing_stage / progress_percent so the
teacher's "Preparing your material" screen can poll it.
"""

import logging
import re
import threading
import uuid
from pathlib import Path

from ..db import session
from . import academic
from .notify import notify, notify_students_of_material

log = logging.getLogger("curio.ingestion")

TARGET_CHUNK = 800
MAX_CHUNK = 1200
MAX_SUBTOPICS = 8

_converter = None
_converter_lock = threading.Lock()


def _get_converter():
    """Docling is heavy to load — create it once, on first use."""
    global _converter
    with _converter_lock:
        if _converter is None:
            from docling.document_converter import DocumentConverter  # type: ignore

            _converter = DocumentConverter()
        return _converter


# ----------------------------------------------------------------- extraction


def extract_blocks(path: Path, page_offset: int = 0) -> list[dict]:
    """Docling -> [{text, heading, page}] in reading order (OCR for scans/images)."""
    from docling_core.types.doc import DocItemLabel  # type: ignore

    result = _get_converter().convert(str(path))
    doc = result.document
    blocks, heading = [], "Introduction"
    for item, _level in doc.iterate_items():
        label = getattr(item, "label", None)
        page = item.prov[0].page_no + page_offset if getattr(item, "prov", None) else None
        if label in (DocItemLabel.SECTION_HEADER, DocItemLabel.TITLE):
            text = (getattr(item, "text", "") or "").strip()
            if text:
                heading = text
            continue
        text = getattr(item, "text", None)
        if text is None and hasattr(item, "export_to_markdown"):
            try:
                text = item.export_to_markdown(doc=doc)
            except Exception:  # tables/pictures without text
                text = None
        if text and text.strip():
            blocks.append({"text": text.strip(), "heading": heading, "page": page})
    return blocks


def extract_text_file(text: str) -> list[dict]:
    blocks, heading = [], "Notes"
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        if re.match(r"^#{1,6}\s+", line):
            heading = re.sub(r"^#{1,6}\s+", "", line)
        else:
            blocks.append({"text": line, "heading": heading, "page": 1})
    return blocks


# ----------------------------------------------------------------- chunking


def _split_sentences(text: str) -> list[str]:
    parts = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
    out = []
    for p in parts:
        while len(p) > MAX_CHUNK:  # hard-split very long sentences
            cut = p.rfind(" ", 0, MAX_CHUNK)
            cut = cut if cut > 0 else MAX_CHUNK
            out.append(p[:cut])
            p = p[cut:].strip()
        if p:
            out.append(p)
    return out


def make_chunks(blocks: list[dict]) -> list[dict]:
    """Group blocks by heading into ~800-char chunks, tracking page ranges."""
    chunks: list[dict] = []
    current = None

    def flush():
        nonlocal current
        if current and len(current["content"].strip()) >= 30:
            chunks.append(current)
        current = None

    for block in blocks:
        for sentence in _split_sentences(block["text"]):
            if current and (current["topic"] != block["heading"] or len(current["content"]) + len(sentence) + 1 > TARGET_CHUNK):
                flush()
            if current is None:
                current = {"topic": block["heading"], "content": sentence, "start_page": block["page"] or 0, "end_page": block["page"] or 0}
            else:
                current["content"] += " " + sentence
                current["end_page"] = block["page"] or current["end_page"]
    flush()
    return chunks


# Headings that are course boilerplate rather than teachable topics.
_NOT_TOPICS = ("introduction", "notes", "content", "outline", "agenda", "reference", "objective", "bibliography",
               "acknowledg", "course info", "not being covered", "lab", "assignment", "grading", "summary", "thank")


def subtopics_from_chunks(chunks: list[dict]) -> list[str]:
    seen, names = set(), []
    for c in chunks:
        name = re.sub(r"\s+", " ", c["topic"]).strip(" #:-")
        key = name.lower()
        if len(name) < 4 or len(name) > 120 or key in seen or any(w in key for w in _NOT_TOPICS):
            continue
        seen.add(key)
        names.append(name)
        if len(names) >= MAX_SUBTOPICS:
            break
    return names


# ----------------------------------------------------------------- pipeline


def _stage(material_id: int, stage: str, percent: int, status: str = "processing", **extra) -> None:
    sets = ["processing_stage = ?", "progress_percent = ?", "processing_status = ?"]
    params: list = [stage, percent, status]
    for col, val in extra.items():
        sets.append(f"{col} = ?")
        params.append(val)
    with session() as db:
        db.execute(f"UPDATE materials SET {', '.join(sets)} WHERE material_id = ?", *params, material_id)


_pipeline_lock = threading.Lock()  # one material at a time (Docling/embeddings aren't thread-safe)


def process_material(material_id: int, files: list[str], text: str | None = None, week_no: int | None = None) -> None:
    """Background job. Never raises: failures are stored on the material."""
    try:
        with _pipeline_lock:
            _run(material_id, files, text, week_no)
    except Exception as exc:  # noqa: BLE001
        log.exception("Processing failed for material %s", material_id)
        _stage(material_id, "failed", 100, "failed", error_message=str(exc)[:2000])
        with session() as db:
            m = db.one("SELECT uploaded_by, title FROM materials WHERE material_id = ?", material_id)
            if m and m["uploaded_by"]:
                notify(db, m["uploaded_by"], title="Processing failed", message=f"“{m['title']}” could not be processed: {exc}",
                       kind="failed", action_type="material_status", action_label="View details", target_id=material_id)


def _run(material_id: int, files: list[str], text: str | None, week_no: int | None) -> None:
    with session() as db:
        m = db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", material_id)
        course = academic.material_course(db, material_id)
    file_type = m["file_type"]

    # 1) Extraction -------------------------------------------------------
    _stage(material_id, "extracting", 35)
    if file_type in ("audio", "video"):
        # Voice/video transcription is planned for later: keep the file, skip indexing.
        _stage(material_id, "indexed", 100, "indexed", word_count=0,
               error_message="Transcription for audio/video is not available yet; the file is stored and playable.")
        _after_indexed(material_id)
        return

    if file_type == "text":
        blocks = extract_text_file(text or "")
    else:
        blocks = []
        for index, f in enumerate(files):
            # Multiple images: each file counts as one page.
            offset = index if len(files) > 1 else 0
            blocks += extract_blocks(Path(f), page_offset=offset)

    words = sum(len(b["text"].split()) for b in blocks)
    pages = max((b["page"] or 0 for b in blocks), default=0) or (len(files) if files else 1)
    if not blocks:
        raise ValueError("No readable text was found in this material.")

    # 2) Analysis: chunks + topics ------------------------------------------
    _stage(material_id, "analyzing", 65, total_pages=pages, word_count=words)
    chunks = make_chunks(blocks)
    topic_by_name: dict[str, int] = {}

    with session() as db:
        if course and course["course_id"] and week_no and m["uploader_role"] == "teacher":
            parent_id = db.scalar(
                "SELECT topic_id FROM topics WHERE course_id = ? AND session_id = ? AND week_no = ? AND parent_topic_id IS NULL",
                course["course_id"], course["session_id"], week_no,
            )
            if not parent_id:
                parent_id = db.insert(
                    "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
                    "OUTPUT INSERTED.topic_id VALUES (?, ?, NULL, ?, ?)",
                    course["course_id"], course["session_id"], week_no, m["title"],
                )
            for name in subtopics_from_chunks(chunks):
                existing = db.scalar("SELECT topic_id FROM topics WHERE parent_topic_id = ? AND topic_name = ?", parent_id, name)
                topic_by_name[name] = existing or db.insert(
                    "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
                    "OUTPUT INSERTED.topic_id VALUES (?, ?, ?, ?, ?)",
                    course["course_id"], course["session_id"], parent_id, week_no, name,
                )
            db.execute("UPDATE materials SET topic_id = ? WHERE material_id = ?", parent_id, material_id)

    # 3) Indexing: embeddings + chunk rows -----------------------------------
    _stage(material_id, "indexing", 85)
    import vector_db  # Backend/vector_db.py (loads the embedding model)

    vector_doc_id = f"material-{material_id}-{uuid.uuid4().hex[:8]}"
    try:
        vector_db.delete_material_chunks(material_id)  # re-processing
    except Exception:  # noqa: BLE001
        pass
    vector_ids = vector_db.store_material_chunks(
        {
            "material_id": material_id,
            "vector_document_id": vector_doc_id,
            "course_id": course["course_id"] if course else None,
            "offered_id": course["offered_id"] if course else None,
            "allocation_id": m["allocation_id"],
            "filename": m["original_filename"] or m["title"],
        },
        chunks,
    )

    with session() as db:
        db.execute("DELETE FROM document_chunks WHERE material_id = ?", material_id)
        for i, chunk in enumerate(chunks):
            topic_id = topic_by_name.get(re.sub(r"\s+", " ", chunk["topic"]).strip(" #:-"))
            db.execute(
                "INSERT INTO document_chunks (material_id, topic_id, chunk_index, chunk_text, page_number, "
                "section_heading, token_count, embedding_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                material_id, topic_id, i, chunk["content"], chunk["start_page"] or None,
                chunk["topic"][:255], int(len(chunk["content"].split()) * 1.3), vector_ids[i],
            )
        db.execute(
            "UPDATE materials SET vector_document_id = ?, processing_stage = 'indexed', progress_percent = 100, "
            "processing_status = 'indexed', error_message = NULL WHERE material_id = ?",
            vector_doc_id, material_id,
        )
    _after_indexed(material_id)


def _after_indexed(material_id: int) -> None:
    """Notify the uploader, and students for teacher uploads."""
    with session() as db:
        m = db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", material_id)
        course = academic.material_course(db, material_id)
        course_label = f"{course['course_code']}" if course else ""
        if m["uploaded_by"]:
            notify(
                db, m["uploaded_by"],
                title="Uploaded & processed",
                message=f"Your material “{m['title']}” is ready{(' for ' + course_label) if course_label else ''}.",
                kind="processed", action_type="open_material", action_label="View Material", target_id=material_id,
                allocation_id=m["allocation_id"],
            )
        if m["uploader_role"] == "teacher" and m["visibility"] == "public":
            notify_students_of_material(
                db, {**m, "offered_id": m["offered_id"] or (course or {}).get("offered_id")}, m["uploader_name"]
            )


def start_processing(material_id: int, files: list[str], text: str | None = None, week_no: int | None = None) -> None:
    """Run the pipeline on a daemon thread so the upload request returns immediately."""
    threading.Thread(target=process_material, args=(material_id, files, text, week_no), daemon=True).start()
