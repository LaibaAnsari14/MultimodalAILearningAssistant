"""
Deleting a material everywhere it is referenced: database rows, vector
embeddings (ChromaDB) and the uploaded files. Used by teachers (own uploads)
and admins (any upload).
"""

import json
import logging

from ..config import settings
from ..db import Db

log = logging.getLogger("curio.removal")


def delete_material(db: Db, material_id: int) -> None:
    files = json.loads(db.scalar("SELECT file_url FROM materials WHERE material_id = ?", material_id) or "[]")
    chunk_ids = "SELECT chunk_id FROM document_chunks WHERE material_id = ?"

    # Rows that point at this material's chunks.
    db.execute(f"UPDATE chat_history SET source_chunk_id = NULL WHERE source_chunk_id IN ({chunk_ids})", material_id)
    db.execute(f"UPDATE flashcards SET chunk_id = NULL WHERE chunk_id IN ({chunk_ids})", material_id)
    db.execute(f"DELETE FROM keypoints WHERE chunk_id IN ({chunk_ids})", material_id)
    db.execute(
        "UPDATE quiz_questions SET bank_question_id = NULL WHERE bank_question_id IN "
        "(SELECT bank_question_id FROM question_bank WHERE material_id = ?)",
        material_id,
    )
    db.execute(f"UPDATE question_bank SET chunk_id = NULL WHERE chunk_id IN ({chunk_ids})", material_id)

    # Rows that point at the material itself. Saved quizzes, decks and chats stay, unlinked.
    db.execute("DELETE FROM bookmarks WHERE material_id = ?", material_id)
    db.execute("DELETE FROM summaries WHERE material_id = ?", material_id)
    for table in ("chat_history", "quizzes", "flashcard_decks", "study_activity"):
        db.execute(f"UPDATE {table} SET material_id = NULL WHERE material_id = ?", material_id)
    db.execute("DELETE FROM notifications WHERE action_type IN ('open_material', 'material_status', 'review_upload') AND target_id = ?",
               str(material_id))
    db.execute("DELETE FROM materials WHERE material_id = ?", material_id)  # chunks, keypoints, question bank cascade

    try:
        import vector_db  # Backend/vector_db.py

        vector_db.delete_material_chunks(material_id)
    except Exception:  # noqa: BLE001 - the DB rows are gone; stale vectors are filtered out by material id
        log.exception("Could not delete vectors for material %s", material_id)

    root = settings.upload_dir.resolve()
    for f in files:
        for path in ((settings.upload_dir / f).resolve(), (settings.upload_dir / f"{f}.preview.pdf").resolve(),
                     (settings.upload_dir / f"{f}.preview.html").resolve()):
            if root in path.parents and path.exists():
                try:
                    path.unlink()
                except OSError:
                    log.warning("Could not delete %s", path)
