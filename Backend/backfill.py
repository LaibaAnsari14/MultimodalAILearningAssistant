"""
One-off repair of rows created before page numbers / chunk links were stored.
Safe to run more than once: it only fills values that are still NULL.

    cd Backend
    python backfill.py

1. Chunks of Word documents without page numbers -> pages found in the
   material's PDF preview (document_chunks.page_number, the vector metadata and
   materials.total_pages).
2. Tutor answers -> chat_history.citation_page and the page in stored citations.
3. Uploads without a week -> the week in their title ("AI WK 4 ..." -> 4).
4. Flashcards without chunk_id / topic_id -> the chunk each card was written
   from, and that chunk's (or its material's week) topic. A card keeps a NULL
   topic only when its week has no topic yet (no teacher lecture for that week).
"""

import json
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.config import settings  # noqa: E402
from app.db import session  # noqa: E402
from app.routers.practice import _chunks, _tokens, match_chunk, material_topics  # noqa: E402
from app.services import ingestion, pages, preview  # noqa: E402
from app.services.schema import ensure_schema  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger("backfill")


def chunk_pages() -> None:
    with session() as db:
        materials = db.all(
            """
            SELECT m.material_id, m.title, m.file_url FROM materials m
            WHERE m.processing_status = 'indexed'
              AND EXISTS (SELECT 1 FROM document_chunks dc WHERE dc.material_id = m.material_id)
              AND NOT EXISTS (SELECT 1 FROM document_chunks dc WHERE dc.material_id = m.material_id AND dc.page_number IS NOT NULL)
            """
        )
    for m in materials:
        files = json.loads(m["file_url"] or "[]")
        if len(files) != 1 or not preview.needs_preview(files[0]):
            continue
        source = settings.upload_dir / files[0]
        with session() as db:
            rows = db.all(
                "SELECT chunk_id, chunk_text, embedding_id FROM document_chunks WHERE material_id = ? ORDER BY chunk_index",
                m["material_id"],
            )
            ranges, page_count = pages.page_ranges([r["chunk_text"] for r in rows], source)
            for r, (start, _end) in zip(rows, ranges):
                db.execute("UPDATE document_chunks SET page_number = ? WHERE chunk_id = ?", start, r["chunk_id"])
            db.execute("UPDATE materials SET total_pages = ? WHERE material_id = ?", page_count, m["material_id"])
        try:
            import vector_db

            vector_db.update_chunk_pages({r["embedding_id"]: rng for r, rng in zip(rows, ranges) if r["embedding_id"]})
        except Exception:  # noqa: BLE001 - the tutor reads pages from the database anyway
            log.exception("Couldn't update vector metadata for material %s", m["material_id"])
        log.info("Material %s (%s): %s chunks on %s pages", m["material_id"], m["title"], len(rows), page_count)


def _page_label(where: str, label: str) -> str:
    return label if " · " in label else f"{label} · {where}"


def chat_citations() -> None:
    with session() as db:
        rows = db.all(
            """
            SELECT ch.chat_id, ch.material_id, ch.ai_response, dc.page_number, m.file_type
            FROM chat_history ch
            JOIN document_chunks dc ON dc.chunk_id = ch.source_chunk_id
            LEFT JOIN materials m   ON m.material_id = ch.material_id
            WHERE ch.citation_page IS NULL AND dc.page_number IS NOT NULL
            """
        )
        for r in rows:
            page = r["page_number"]
            where = f"slide {page}" if r["file_type"] == "slides" else f"p. {page}"
            try:
                blocks = json.loads(r["ai_response"])
            except (TypeError, ValueError):
                blocks = None
            if isinstance(blocks, list):
                for b in blocks:
                    if isinstance(b, dict) and b.get("type") == "citation" and str(b.get("material_id")) == str(r["material_id"]) \
                            and not b.get("page"):
                        b.update(page=page, end_page=page, label=_page_label(where, str(b.get("label") or "")))
            db.execute(
                "UPDATE chat_history SET citation_page = ?, ai_response = ? WHERE chat_id = ?",
                page, json.dumps(blocks, ensure_ascii=False) if isinstance(blocks, list) else r["ai_response"], r["chat_id"],
            )
        log.info("Tutor answers given a citation page: %s", len(rows))


def material_weeks() -> None:
    with session() as db:
        rows = db.all("SELECT material_id, title, original_filename FROM materials WHERE week_no IS NULL")
        n = 0
        for r in rows:
            week = ingestion.week_from_title(r["title"]) or ingestion.week_from_title(r["original_filename"])
            if week:
                db.execute("UPDATE materials SET week_no = ? WHERE material_id = ?", week, r["material_id"])
                n += 1
        log.info("Uploads given a week from their title: %s", n)


def chunk_topics() -> None:
    """Teacher-lecture chunks whose heading isn't a sub-topic belong to the week topic."""
    with session() as db:
        n = db.execute(
            """
            UPDATE dc SET dc.topic_id = m.topic_id
            FROM document_chunks dc
            JOIN materials m ON m.material_id = dc.material_id
            JOIN users u ON u.user_id = m.uploaded_by AND u.role = 'teacher'
            WHERE dc.topic_id IS NULL AND m.topic_id IS NOT NULL
            """
        )
        log.info("Chunks given their week topic: %s", n)


def flashcard_links() -> None:
    with session() as db:
        decks = db.all(
            """
            SELECT DISTINCT d.deck_id, d.material_id FROM flashcard_decks d
            JOIN flashcards f ON f.deck_id = d.deck_id
            WHERE (f.chunk_id IS NULL OR f.topic_id IS NULL) AND d.material_id IS NOT NULL
            """
        )
        fixed = 0
        for d in decks:
            chunks = _chunks(db, [d["material_id"]])
            if not chunks:
                continue
            tokens = [_tokens(f"{c.get('heading') or ''} {c['text']}") for c in chunks]
            topics = material_topics(db, [d["material_id"]])
            cards = db.all(
                "SELECT flashcard_id, text_statement, answer, explanation, page_number, chunk_id, topic_id FROM flashcards "
                "WHERE deck_id = ? AND (chunk_id IS NULL OR topic_id IS NULL)",
                d["deck_id"],
            )
            by_id = {c["chunk_id"]: c for c in chunks}
            for card in cards:
                chunk = by_id.get(card["chunk_id"]) or match_chunk(
                    {"front": card["text_statement"], "back": card["answer"], "explanation": card["explanation"] or "",
                     "page": card["page_number"]},
                    chunks, tokens,
                )
                topic_id = card["topic_id"] or chunk.get("topic_id") or topics.get(d["material_id"])
                if card["chunk_id"] == chunk["chunk_id"] and card["topic_id"] == topic_id:
                    continue  # nothing new to fill in
                db.execute(
                    "UPDATE flashcards SET chunk_id = ?, topic_id = ?, page_number = COALESCE(page_number, ?) WHERE flashcard_id = ?",
                    chunk["chunk_id"], topic_id, chunk.get("page"), card["flashcard_id"],
                )
                fixed += 1
        log.info("Flashcards linked to their chunk/topic: %s", fixed)


if __name__ == "__main__":
    ensure_schema()
    chunk_pages()
    chat_citations()
    material_weeks()
    chunk_topics()
    flashcard_links()
