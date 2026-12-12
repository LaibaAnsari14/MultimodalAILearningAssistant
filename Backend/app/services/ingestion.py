"""
Material processing pipeline (runs in the background after an upload).

  uploaded (10%) -> extracting (35%, Docling text + OCR; Whisper for audio;
  vision-model descriptions for images) -> analyzing (65%,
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
from . import academic, media, pages, preview
from .notify import notify, notify_students_of_material

log = logging.getLogger("curio.ingestion")

TARGET_CHUNK = 800
# A chunk ends at a page break once it has this much text, so most chunks sit on
# exactly one page and tutor citations can name that page.
MIN_PAGE_CHUNK = 200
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


_DATA_IMAGE = re.compile(r"!\[[^\]]*\]\(data:[^)]*\)")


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
        # Pictures export as markdown with the image inlined as base64; keep only real text.
        text = _DATA_IMAGE.sub(" ", text or "").strip()
        if text and re.search(r"[A-Za-z0-9]", text):
            blocks.append({"text": text, "heading": heading, "page": page})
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
    """Group blocks by heading into ~800-char chunks, tracking page ranges.
    A new chunk starts at a page break (unless the current one is still very short),
    so citations can point at an exact page."""
    chunks: list[dict] = []
    current = None

    def flush():
        nonlocal current
        if current and len(current["content"].strip()) >= 30:
            chunks.append(current)
        current = None

    for block in blocks:
        for sentence in _split_sentences(block["text"]):
            new_page = bool(current and block["page"] and current["end_page"] and block["page"] != current["end_page"])
            if current and (
                current["topic"] != block["heading"]
                or len(current["content"]) + len(sentence) + 1 > TARGET_CHUNK
                or (new_page and len(current["content"]) >= MIN_PAGE_CHUNK)
            ):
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


def _link_week_topics(db, material_id: int, title: str, course: dict, week_no: int, chunks: list[dict]) -> tuple[int, dict[str, int]]:
    """Create (or reuse) the week module and its sub-topics for a teacher material and
    link the material to the week. Returns (week topic_id, {sub-topic name: topic_id})."""
    parent_id = db.scalar(
        "SELECT topic_id FROM topics WHERE course_id = ? AND session_id = ? AND week_no = ? AND parent_topic_id IS NULL",
        course["course_id"], course["session_id"], week_no,
    )
    if not parent_id:
        parent_id = db.insert(
            "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
            "OUTPUT INSERTED.topic_id VALUES (?, ?, NULL, ?, ?)",
            course["course_id"], course["session_id"], week_no, title,
        )
    topic_by_name: dict[str, int] = {}
    for name in subtopics_from_chunks(chunks):
        existing = db.scalar("SELECT topic_id FROM topics WHERE parent_topic_id = ? AND topic_name = ?", parent_id, name)
        topic_by_name[name] = existing or db.insert(
            "INSERT INTO topics (course_id, session_id, parent_topic_id, week_no, topic_name) "
            "OUTPUT INSERTED.topic_id VALUES (?, ?, ?, ?, ?)",
            course["course_id"], course["session_id"], parent_id, week_no, name,
        )
    db.execute("UPDATE materials SET topic_id = ?, week_no = ? WHERE material_id = ?", parent_id, week_no, material_id)
    return parent_id, topic_by_name


def chunk_topic(heading: str | None, topic_by_name: dict[str, int], week_topic_id: int | None) -> int | None:
    """The chunk's sub-topic, or the week topic when its heading isn't one (boilerplate
    headings, headings past MAX_SUBTOPICS). None only for materials without a week topic."""
    return topic_by_name.get(re.sub(r"\s+", " ", heading or "").strip(" #:-")) or week_topic_id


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
        week_topic_id, topic_by_name = _link_week_topics(db, material_id, m["title"], course, week_no, chunks)
        for r in rows:
            db.execute("UPDATE document_chunks SET topic_id = ? WHERE chunk_id = ?",
                       chunk_topic(r["section_heading"], topic_by_name, week_topic_id), r["chunk_id"])
        return week_topic_id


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


def _build_previews(files: list[str]) -> None:
    """Convert Office uploads to a viewable preview now, so the first open is instant."""
    from . import preview

    for f in files:
        if preview.needs_preview(f):
            try:
                preview.ensure_preview(f)
            except Exception:  # noqa: BLE001 - previews are best-effort; the viewer retries on open
                log.exception("Preview generation failed for %s", f)


def process_material(material_id: int, files: list[str], text: str | None = None, week_no: int | None = None) -> None:
    """Background job. Never raises: failures are stored on the material."""
    try:
        with _pipeline_lock:
            _run(material_id, files, text, week_no)
        _build_previews(files)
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
    duration = None
    if file_type == "audio":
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
        blocks = []
        for index, f in enumerate(files):
            # Multiple images: each file counts as one page.
            offset = index if len(files) > 1 else 0
            try:
                blocks += extract_blocks(Path(f), page_offset=offset)
            except Exception:  # noqa: BLE001 - an image may still be understood by the vision model
                if Path(f).suffix.lower() not in media.IMAGE_EXT:
                    raise
                log.exception("OCR failed for %s", f)
            if Path(f).suffix.lower() in media.IMAGE_EXT:
                # Diagrams/figures: OCR reads the words, the vision model explains the picture.
                description = media.describe_image(f)
                if description:
                    blocks.append({"text": description, "heading": "Image description", "page": index + 1})
        # Word documents come without page numbers: find each block's page in the
        # PDF export the viewer shows, so citations can name the exact page.
        if len(files) == 1 and preview.needs_preview(files[0]) and pages.needs_pages(blocks):
            ranges, page_count = pages.page_ranges([b["text"] for b in blocks], files[0])
            for b, (start, _end) in zip(blocks, ranges):
                b["page"] = start
            log.info("Material %s: located %s blocks on %s pages", material_id, len(blocks), page_count)

    words = sum(len(b["text"].split()) for b in blocks)
    page_total = max((b["page"] or 0 for b in blocks), default=0) or (len(files) if files else 1)
    if not blocks:
        raise ValueError("No readable text was found in this material.")

    # 2) Analysis: chunks + topics ------------------------------------------
    _stage(material_id, "analyzing", 65, total_pages=None if duration is not None else page_total, word_count=words,
           **({"duration_seconds": duration} if duration is not None else {}))
    chunks = make_chunks(blocks)
    topic_by_name: dict[str, int] = {}
    week_topic_id = None  # student uploads stay untagged: they don't define course topics

    if m["uploader_role"] == "teacher" and not week_no:
        week_no = week_from_title(m["title"]) or week_from_title(m["original_filename"])
    with session() as db:
        if course and course["course_id"] and week_no and m["uploader_role"] == "teacher":
            week_topic_id, topic_by_name = _link_week_topics(db, material_id, m["title"], course, week_no, chunks)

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
        # Re-processing: unlink rows that point at the old chunks before replacing them.
        old_chunks = "SELECT chunk_id FROM document_chunks WHERE material_id = ?"
        db.execute(f"UPDATE chat_history SET source_chunk_id = NULL WHERE source_chunk_id IN ({old_chunks})", material_id)
        db.execute(f"UPDATE flashcards SET chunk_id = NULL WHERE chunk_id IN ({old_chunks})", material_id)
        db.execute(f"UPDATE question_bank SET chunk_id = NULL WHERE chunk_id IN ({old_chunks})", material_id)
        db.execute(f"DELETE FROM keypoints WHERE chunk_id IN ({old_chunks})", material_id)
        db.execute("DELETE FROM document_chunks WHERE material_id = ?", material_id)
        for i, chunk in enumerate(chunks):
            topic_id = chunk_topic(chunk["topic"], topic_by_name, week_topic_id)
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
