"""Hybrid Tutor retrieval. Only pass IDs authorized by academic.visible_material_ids."""
import logging
import re

log = logging.getLogger(__name__)
_STOP = set("a an and are as at be by can could describe do does explain for from give how i in is it me my of on or please tell that the this to what when where which why with you your".split())


def retrieve(db, query, material_ids, topic_ids):
    if not material_ids:
        return []
    ranks = {}
    try:
        import vector_db
        for rank, hit in enumerate(vector_db.search_materials(query, material_ids, top_k=8)):
            meta = hit["metadata"]
            ranks[(int(meta["material_id"]), int(meta["chunk_index"]))] = rank
    except Exception:
        log.warning("Tutor vector lookup failed, using SQL chunks", exc_info=True)

    terms = list(dict.fromkeys(t for t in re.findall(r"[^\W_]{2,}", query.lower()) if t not in _STOP))[:12]
    # Search SQL even with vector hits: a partial collection can omit entire uploads.
    score = " + ".join("CASE WHEN CHARINDEX(?, LOWER(dc.chunk_text)) > 0 THEN 1 ELSE 0 END" for _ in terms) or "0"
    candidates = []
    for offset in range(0, len(material_ids), 900):
        ids = material_ids[offset:offset + 900]
        marks = ",".join("?" * len(ids))
        vector = " OR ".join("(dc.material_id = ? AND dc.chunk_index = ?)" for _ in ranks) or "1=0"
        rows = db.all(f"""
            SELECT dc.material_id, dc.chunk_index, dc.chunk_text, dc.page_number,
                   dc.topic_id, m.topic_id AS parent_id, m.title, m.original_filename, s.matches
            FROM document_chunks dc JOIN materials m ON m.material_id = dc.material_id
            CROSS APPLY (SELECT {score} AS matches) s
            WHERE m.processing_status = 'indexed' AND dc.material_id IN ({marks})
              AND (s.matches > 0 OR {vector})
        """, *terms, *ids, *(value for key in ranks for value in key))
        for row in rows:
            key = row["material_id"], row["chunk_index"]
            text = (row["chunk_text"] or "").strip()
            if not text:
                continue
            focused = row["topic_id"] in topic_ids or row["parent_id"] in topic_ids
            weight = row["matches"] / max(len(terms), 1) + 0.2 * focused
            if key in ranks:
                weight += 0.65 / (1 + ranks[key] / 4)
            candidates.append((weight, {"content": text, "metadata": {
                "material_id": key[0], "chunk_index": key[1], "start_page": row["page_number"],
                "filename": row["title"] or row["original_filename"],
            }}))
    candidates.sort(key=lambda item: item[0], reverse=True)
    return [hit for _, hit in candidates[:6]]
