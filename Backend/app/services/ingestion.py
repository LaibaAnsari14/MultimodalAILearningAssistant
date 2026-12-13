"""
Material processing pipeline (runs in the background after an upload).

  uploaded (10%) -> extracting (35%, Docling text + OCR; Whisper for audio/video;
  vision-model descriptions for images) -> analyzing (65%,
  headings -> topics) -> indexing (85%, embeddings -> ChromaDB + document_chunks)
  -> indexed (100%)

Progress is written to materials.processing_stage / progress_percent so the
teacher's "Preparing your material" screen can poll it.
"""

import logging
import os
import re
import threading
import uuid
from pathlib import Path
from zipfile import ZipFile

from ..db import session
from . import academic, media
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


def _photo_text(path: Path) -> str:
    """Read a photo with orientation correction and contrast enhancement."""
    import pytesseract
    from PIL import Image, ImageFilter, ImageOps

    with Image.open(path) as source:
        image = ImageOps.grayscale(ImageOps.exif_transpose(source))
        image.thumbnail((2400, 2400))
        image = ImageOps.autocontrast(image, cutoff=1).filter(ImageFilter.SHARPEN)
        executable = os.getenv("TESSERACT_CMD")
        if executable:
            pytesseract.pytesseract.tesseract_cmd = executable
        return pytesseract.image_to_string(
            image, lang=os.getenv("TESSERACT_LANG", "eng"), config="--psm 11", timeout=30,
        ).strip()


def extract_blocks(path: Path, page_offset: int = 0) -> list[dict]:
    """Docling -> [{text, heading, page}] in reading order (OCR for scans/images)."""
    if path.suffix.lower() in {".txt", ".md"}:
        blocks = extract_text_file(path.read_text(encoding="utf-8-sig"))
        for block in blocks:
            block["page"] += page_offset
        return blocks
    if path.suffix.lower() in media.IMAGE_EXT:
        try:
            text = _photo_text(path)
            if text:
                return [{"text": text, "heading": "Photo notes", "page": page_offset + 1}]
        except Exception:
            log.warning("Tesseract could not read %s; trying Docling", path.name, exc_info=True)
    from docling_core.types.doc import DocItemLabel  # type: ignore

    result = _get_converter().convert(str(path))
    doc = result.document
    blocks, heading = [], "Introduction"
    for item, _level in doc.iterate_items():
        label = getattr(item, "label", None)
        page = item.prov[0].page_no + page_offset if getattr(item, "prov", None) else page_offset + 1
        if label in (DocItemLabel.SECTION_HEADER, DocItemLabel.TITLE):
            text = (getattr(item, "text", "") or "").strip()
            if text:
                heading = text
                blocks.append({"text": text, "heading": heading, "page": page})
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
        if current and current["content"].strip():
            chunks.append(current)
        current = None

    for block in blocks:
        for sentence in _split_sentences(block["text"]):
            if current and (current["topic"] != block["heading"] or current["start_page"] != block["page"] or len(current["content"]) + len(sentence) + 1 > TARGET_CHUNK):
                flush()
            if current is None:
                current = {"topic": block["heading"], "content": sentence, "start_page": block["page"] or 1, "end_page": block["page"] or 0}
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
        if key.startswith(("transcript ", "image description")):  # generated headings, not lecture topics
            continue
        if len(name) < 4 or len(name) > 120 or key in seen or any(w in key for w in _NOT_TOPICS):
            continue
        seen.add(key)
        names.append(name)
        if len(names) >= MAX_SUBTOPICS:
            break
    return names


# ----------------------------------------------------------------- weeks / topics

_WEEK_RE = re.compile(r"(?:\bweek|\bwk)[\s\-_.]*0*(\d{1,2})(?!\d)", re.I)


def week_from_title(text: str | None) -> int | None:
    """'AI-WK-1-Lec-1-2' -> 1, 'Wk03 Supervised Learning' -> 3, 'Week 12 notes' -> 12."""
    match = _WEEK_RE.search(text or "")
    if not match:
        return None
    week = int(match.group(1))
    return week if 1 <= week <= 30 else None


def _link_week_topics(db, material_id: int, title: str, course: dict, week_no: int, chunks: list[dict]) -> dict[str, int]:
    """Create (or reuse) the week module and its sub-topics for a teacher material and
    link the material to the week. Returns {sub-topic name: topic_id}."""
    parent_id = db.scalar(
        "SELECT TOP 1 topic_id FROM topics WITH (UPDLOCK, HOLDLOCK) WHERE course_id = ? AND session_id = ? AND week_no = ? AND parent_topic_id IS NULL ORDER BY topic_id",
        course["course_id"], course["session_id"], week_no,
    )
    if not parent_id:
        parent_id = db.insert(
            "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
            "OUTPUT INSERTED.topic_id VALUES (?, ?, NULL, ?, ?)",
            course["course_id"], course["session_id"], week_no, title[:255],
        )
    topic_by_name: dict[str, int] = {}
    for name in subtopics_from_chunks(chunks):
        existing = db.scalar("SELECT topic_id FROM topics WHERE parent_topic_id = ? AND LOWER(topic_name) = LOWER(?)", parent_id, name)
        topic_by_name[name.casefold()] = existing or db.insert(
            "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
            "OUTPUT INSERTED.topic_id VALUES (?, ?, ?, ?, ?)",
            course["course_id"], course["session_id"], parent_id, week_no, name,
        )
    db.execute("UPDATE materials SET topic_id = ?, week_no = ? WHERE material_id = ?", parent_id, week_no or None, material_id)
    topic_by_name[""] = parent_id
    return topic_by_name


def link_material_to_week(material_id: int, week_no: int) -> int:
    """Attach an already-processed teacher material to a week (Topic Tracker) using its
    stored chunks — no re-extraction needed. Returns the week topic id."""
    with session() as db:
        m = db.one("SELECT material_id, title FROM materials WHERE material_id = ?", material_id)
        course = academic.material_course(db, material_id)
        if not m or not course or not course["course_id"]:
            raise ValueError(f"Material {material_id} has no course.")
        rows = db.all(
            "SELECT chunk_id, section_heading FROM document_chunks WHERE material_id = ? ORDER BY chunk_index", material_id
        )
        chunks = [{"topic": r["section_heading"] or "", "content": ""} for r in rows]
        topic_by_name = _link_week_topics(db, material_id, m["title"], course, week_no, chunks)
        for r in rows:
            topic_id = topic_by_name.get(re.sub(r"\s+", " ", r["section_heading"] or "").strip(" #:-").casefold(), topic_by_name[""])
            if topic_id:
                db.execute("UPDATE document_chunks SET topic_id = ? WHERE chunk_id = ?", topic_id, r["chunk_id"])
        return db.scalar("SELECT topic_id FROM materials WHERE material_id = ?", material_id)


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


def _build_previews(files: list[str]) -> str | None:
    """Convert Office uploads to a viewable preview now, so the first open is instant."""
    from . import preview

    for f in files:
        if preview.needs_preview(f) and not preview.ensure_preview(f):
            return "A viewable preview could not be generated. Download the original file to open it."
    return None


def process_material(material_id: int, files: list[str], text: str | None = None, week_no: int | None = None) -> None:
    """Background job. Never raises: failures are stored on the material."""
    try:
        with _pipeline_lock:
            _run(material_id, files, text, week_no)
        preview_error = _build_previews(files)
        if preview_error:
            _stage(material_id, "indexed", 100, "indexed", error_message=preview_error)
    except Exception as exc:  # noqa: BLE001
        log.exception("Processing failed for material %s", material_id)
        _stage(material_id, "failed", 100, "failed", error_message=(str(exc) or type(exc).__name__)[:2000])
        with session() as db:
            m = db.one("SELECT uploaded_by, title FROM materials WHERE material_id = ?", material_id)
            if m and m["uploaded_by"]:
                notify(db, m["uploaded_by"], title="Processing failed", message=f"“{m['title']}” could not be processed: {exc}",
                       kind="failed", action_type="material_status", action_label="View details", target_id=material_id)


def _page_count(path: Path) -> int:
    extension = path.suffix.lower()
    if extension == ".pdf":
        from pypdfium2 import PdfDocument

        with PdfDocument(path) as pdf:
            return len(pdf)
    if extension == ".pptx":
        with ZipFile(path) as slides:
            return sum(bool(re.fullmatch(r"ppt/slides/slide[0-9]+\.xml", name)) for name in slides.namelist())
    return 1


def _run(material_id: int, files: list[str], text: str | None, week_no: int | None) -> None:
    with session() as db:
        m = db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", material_id)
        course = academic.material_course(db, material_id)
    file_type = m["file_type"]

    # 1) Extraction -------------------------------------------------------
    _stage(material_id, "extracting", 35, error_message=None)
    duration = None
    if file_type in ("audio", "video"):
        # Speech -> English text with Whisper (Urdu lectures are translated), ~1-minute blocks.
        blocks, duration = [], 0
        for f in files:
            t = media.transcribe(f, to_english=True)
            blocks += media.transcript_blocks(t["segments"])
            duration += t["duration"]
            log.info("Transcribed %s: %ss of %s speech", f, t["duration"], t["language"])
        if not blocks:
            raise ValueError("No speech could be recognised in this recording.")
    elif file_type == "text":
        blocks = extract_text_file(text or "")
    else:
        from . import preview

        blocks = []
        pages = 0
        for f in files:
            path = Path(f)
            if path.suffix.lower() in {".doc", ".docx", ".ppt"}:
                resource = preview.ensure_preview(path)
                if resource and resource.suffix.lower() == ".pdf":
                    path = resource
            offset = pages
            pages += _page_count(path)
            is_image = path.suffix.lower() in media.IMAGE_EXT
            try:
                extracted = extract_blocks(path, page_offset=offset)
            except Exception:
                if not is_image:
                    raise
                log.exception("OCR failed for %s", f)
                extracted = []
            blocks.extend(extracted)
            if is_image and sum(len(block["text"].split()) for block in extracted) < 8:
                try:
                    description = media.describe_image(f)
                except Exception:
                    log.warning("Vision model could not describe %s", f, exc_info=True)
                    description = ""
                if description:
                    blocks.append({"text": description, "heading": "Image description", "page": offset + 1})

    words = sum(len(b["text"].split()) for b in blocks)
    if duration is not None or file_type == "text":
        pages = 1
    if not blocks:
        raise ValueError("No readable text was found in this material.")

    # 2) Analysis: chunks + topics ------------------------------------------
    _stage(material_id, "analyzing", 65, total_pages=pages, word_count=words,
           **({"duration_seconds": duration} if duration is not None else {}))
    chunks = make_chunks(blocks)
    topic_by_name: dict[str, int] = {}

    if not week_no:
        week_no = (m["week_no"] or week_from_title(m["title"]) or week_from_title(m["original_filename"])
                   or next((week for block in blocks[:12] if (week := week_from_title(block["text"][:500]))), None))
    with session() as db:
        if course and course["course_id"]:
            topic_title = m["title"] if m["uploader_role"] == "teacher" and week_no else (
                f"Week {week_no}" if week_no else "Unscheduled materials"
            )
            topic_by_name = _link_week_topics(db, material_id, topic_title, course, week_no or 0, chunks)

    for chunk in chunks:
        heading = re.sub(r"\s+", " ", chunk["topic"]).strip(" #:-").casefold()
        chunk["topic_id"] = topic_by_name.get(heading, topic_by_name.get(""))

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
            "visibility": m["visibility"],
            "filename": m["original_filename"] or m["title"],
        },
        chunks,
    )

    with session() as db:
        db.execute("DELETE FROM document_chunks WHERE material_id = ?", material_id)
        for i, chunk in enumerate(chunks):
            db.execute(
                "INSERT INTO document_chunks (material_id, topic_id, chunk_index, chunk_text, page_number, "
                "section_heading, token_count, embedding_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                material_id, chunk["topic_id"], i, chunk["content"], chunk["start_page"],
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
