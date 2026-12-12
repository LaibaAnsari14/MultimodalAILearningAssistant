"""AI tutor: course-scoped RAG chat over the student's visible materials.

A student picks a course and, optionally, a lecture (week module) and a topic
inside it. Retrieval is narrowed to materials linked to that lecture/topic.

Search covers the teachers' uploads only. Student uploads (a classmate's approved
public upload, or the student's own public or private upload) are searched only
when the student picks them in the scope picker; nobody else can pick a private one.

Citations name the page (or slide / time range) of the cited chunk; the page comes
from document_chunks and is also stored in chat_history.citation_page.
Messages are grouped into conversations ("threads") that the history panel lists.

Language: the question's language is detected first (services/language.py).
English questions follow the normal flow. Roman Urdu / Urdu questions are
translated to English, answered from the notes in English, and the answer is
then converted to Urdu with an English definition and exam-answer tip added.
Only English and Urdu (Urdu script or Roman Urdu) are accepted; other languages
get a 422 asking the student to use English or Urdu.
"""

import json
import logging
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse

from ..config import settings
from ..db import Db, get_db
from ..security import CurrentUser, current_user_or_query_token, require_student
from ..services import academic, ingestion, language, llm, media

router = APIRouter(tags=["tutor"])
log = logging.getLogger("curio.tutor")

IMAGE_EXT = media.IMAGE_EXT
AUDIO_EXT = media.AUDIO_EXT
MAX_VOICE_SECONDS = 180
HISTORY_LIMIT = 40
THREAD_LIST_LIMIT = 60
THREAD_ID_RE = re.compile(r"^[A-Za-z0-9-]{1,40}$")

CLASSIFY_SYSTEM = (
    "You decide how a student's question relates to their course. Reply with JSON only: "
    '{"in_excerpts": true|false, "on_topic": true|false}\n'
    '- in_excerpts: true if the EXCERPTS contain information that answers the question (even partly). '
    "An excerpt's section heading counts: a list under the heading \"Domains of AI\" answers \"What are the domains of AI?\"\n"
    '- on_topic: true if the question is about the subject of the course or the selected lecture/topic, '
    "even when the excerpts don't answer it. Course-subject concepts, algorithms, definitions and examples are on topic. "
    "Sports, celebrities, food, weather, politics, small talk or a completely different subject are NOT on topic.\n"
    "Examples for a course on Artificial Intelligence, lecture on Search:\n"
    '"What is breadth-first search?" -> on_topic true\n'
    '"How does A* use a heuristic?" -> on_topic true\n'
    '"Who won the football world cup?" -> on_topic false\n'
    '"Give me a pasta recipe" -> on_topic false'
)

GROUNDED_SYSTEM = (
    "You are CurioCortex, a university tutor. Answer the student's question using ONLY facts stated in the numbered "
    "EXCERPTS from their uploaded course material. Do not add outside facts, examples or numbers. "
    "Use formula only for a real mathematical equation that appears in the excerpts; otherwise null. "
    "Each excerpt's section heading tells you what its text is about; a list under a heading that matches the "
    "question answers it. "
    'If the excerpts do not actually answer the question, set "found" to false.\n'
    "Reply with JSON only: "
    '{"found": true|false, "heading": "short question-style title", '
    '"paragraph": "clear explanation in 2-5 sentences, based only on the excerpts", '
    '"formula": {"expression": "...", "legend": "what each symbol means"} or null, '
    '"sources": [numbers of the excerpts you used]}'
)

RELATED_SYSTEM = (
    "You are CurioCortex, a university tutor. The student's question is about their course topic, but their uploaded "
    "notes don't cover it. Give a short, accurate, general explanation suitable for the course level. "
    "Use formula only for a real mathematical equation; otherwise null. "
    "Reply with JSON only: "
    '{"heading": "short question-style title", "paragraph": "clear explanation in 2-5 sentences", '
    '"formula": {"expression": "...", "legend": "what each symbol means"} or null}'
)

# Vector distance below which a retrieved chunk is clearly about the question;
# such questions are never refused as irrelevant.
CLOSE_MATCH_DISTANCE = 0.9
# Excerpts farther than this from the best match are discarded.
RELATIVE_DISTANCE_CUTOFF = 0.4
MAX_CITATIONS = 3

# Rows written before migration 002 have no thread_id; they form one legacy
# conversation per course with this key.
THREAD_KEY_SQL = "COALESCE(thread_id, CONCAT('legacy-', ISNULL(course_id, 0)))"

# ----------------------------------------------------------------- schema

_schema_ready = False


def _ensure_schema(db: Db) -> None:
    """Add the chat_history columns from migrations 002/003 if they're missing."""
    global _schema_ready
    if _schema_ready:
        return
    try:
        db.execute("IF COL_LENGTH('chat_history', 'thread_id') IS NULL ALTER TABLE chat_history ADD thread_id NVARCHAR(40) NULL")
        db.execute("IF COL_LENGTH('chat_history', 'topic_id') IS NULL ALTER TABLE chat_history ADD topic_id INT NULL")
        db.execute("IF COL_LENGTH('chat_history', 'question_language') IS NULL ALTER TABLE chat_history ADD question_language NVARCHAR(12) NULL")
        db.execute("IF COL_LENGTH('chat_history', 'question_en') IS NULL ALTER TABLE chat_history ADD question_en NVARCHAR(MAX) NULL")
        db.execute("IF COL_LENGTH('chat_history', 'selected_material_ids') IS NULL ALTER TABLE chat_history ADD selected_material_ids NVARCHAR(400) NULL")
        db.commit()
        _schema_ready = True
    except Exception:  # noqa: BLE001
        log.exception("Could not apply migration 002 automatically; run Backend/db/migrations/002_tutor_threads.sql")
        raise HTTPException(500, "The tutor database needs migrations 002 and 003 (Backend/db/migrations/).")


# ----------------------------------------------------------------- helpers


def _course_for(db: Db, user: CurrentUser, course_id: str | int | None) -> dict:
    allocations = academic.student_allocations(db, user.id)
    if not allocations:
        raise HTTPException(404, "You are not enrolled in any course yet.")
    if course_id is not None and str(course_id).isdigit():
        match = next((a for a in allocations if a["course_id"] == int(course_id)), None)
        if match:
            return match
    return allocations[0]


def _upload_options(db: Db, user_id: int, course_id: int) -> list[dict]:
    """Student uploads this student may add to the tutor's search (none are searched by default)."""
    return [
        {
            "id": str(r["material_id"]),
            "title": r["title"],
            "type": academic.ui_material_type(r["file_type"]),
            "week_no": r.get("week_no"),
            "mine": r["uploaded_by"] == user_id,
            "visibility": r["visibility"],
            "uploader": "You" if r["uploaded_by"] == user_id else (r.get("uploader_name") or "Classmate"),
        }
        for r in academic.student_upload_options(db, user_id, course_id)
    ]


def _id_list(value: str | None) -> list[int]:
    seen: list[int] = []
    for part in (value or "").split(","):
        part = part.strip()
        if part.isdigit() and int(part) not in seen:
            seen.append(int(part))
    return seen


def _selected_uploads(db: Db, user_id: int, course_id: int, raw: str) -> list[int]:
    """Validate the student uploads picked for this question."""
    wanted = _id_list(raw)
    if not wanted:
        return []
    allowed = {r["material_id"] for r in academic.student_upload_options(db, user_id, course_id)}
    if any(m not in allowed for m in wanted):
        raise HTTPException(404, "One of the selected uploads isn't available to you. Private uploads can only be used by their owner.")
    return wanted


def _attach_chunk_rows(db: Db, hits: list[dict]) -> None:
    """Chunk id and page of every hit from document_chunks (the source of truth: older
    vector entries of Word documents were stored without pages)."""
    ids = [h["id"] for h in hits if h.get("id")]
    if not ids:
        return
    marks = ",".join("?" * len(ids))
    rows = {
        r["embedding_id"]: r
        for r in db.all(f"SELECT chunk_id, embedding_id, page_number FROM document_chunks WHERE embedding_id IN ({marks})", *ids)
    }
    for h in hits:
        r = rows.get(h.get("id"))
        if not r:
            continue
        h["chunk_id"] = r["chunk_id"]
        if r["page_number"]:
            meta = h["metadata"]
            meta["start_page"] = r["page_number"]
            meta["end_page"] = max(int(meta.get("end_page") or 0), r["page_number"])


def _lectures(topics: list[dict]) -> list[dict]:
    """Week modules (parent topics) with their sub-topics."""
    out = []
    for p in (t for t in topics if t["parent_topic_id"] is None):
        out.append({
            "id": str(p["topic_id"]),
            "week_no": p["week_no"],
            "title": p["topic_name"],
            "topics": [
                {"id": str(c["topic_id"]), "title": c["topic_name"]}
                for c in topics if c["parent_topic_id"] == p["topic_id"]
            ],
        })
    return out


def _resolve_scope(db: Db, course: dict, lecture_id: str | None, topic_id: str | None) -> dict:
    """Validate the chosen lecture/topic against the course and work out which topic ids it covers."""
    topics = academic.course_topics(db, course["course_id"], course["session_id"])
    by_id = {t["topic_id"]: t for t in topics}
    topic = by_id.get(int(topic_id)) if topic_id and str(topic_id).isdigit() else None
    lecture = by_id.get(int(lecture_id)) if lecture_id and str(lecture_id).isdigit() else None
    if topic and topic["parent_topic_id"] is not None:
        lecture = by_id.get(topic["parent_topic_id"]) or lecture
    elif topic:  # a top-level topic is itself a lecture
        lecture, topic = topic, None

    if topic:
        ids = [topic["topic_id"]]
    elif lecture:
        ids = [lecture["topic_id"]] + [t["topic_id"] for t in topics if t["parent_topic_id"] == lecture["topic_id"]]
    else:
        ids = []
    return {
        "lecture": lecture, "topic": topic, "topic_ids": ids, "topics": topics,
        "stored_id": (topic or lecture or {}).get("topic_id"),
    }


def _syllabus(topics: list[dict]) -> str:
    """'Week 1: Intro (Perceptron, Neurons); Week 2: ...' - helps the model judge relevance."""
    parts = []
    for p in (t for t in topics if t["parent_topic_id"] is None):
        children = [c["topic_name"] for c in topics if c["parent_topic_id"] == p["topic_id"]]
        parts.append(f"Week {p['week_no']}: {p['topic_name']}" + (f" ({', '.join(children)})" if children else ""))
    return "; ".join(parts)[:2000]


def _pages(meta: dict, file_type: str | None = None) -> str:
    """Where a chunk is in its material: "p. 4", "pp. 4–5", "slide 7", "slides 7–8",
    "image 2", or the time range of an audio transcript ("03:00–04:00")."""
    if file_type == "audio":
        topic = str(meta.get("topic") or "")
        return topic.replace("Transcript ", "") if topic.startswith("Transcript ") else ""
    start = int(meta.get("start_page") or 0)
    end = max(int(meta.get("end_page") or 0), start)
    if not start:
        return ""
    one, many = {"slides": ("slide", "slides"), "images": ("image", "images")}.get(file_type or "", ("p.", "pp."))
    return f"{one} {start}" if end == start else f"{many} {start}–{end}"


def _excerpts(hits: list[dict]) -> str:
    """Numbered excerpts for the model. The section heading is included because it often
    carries the meaning: a bare list under "Domains of AI" only answers "what are the
    domains of AI?" if the model can see that heading."""
    parts = []
    for i, h in enumerate(hits, start=1):
        meta = h["metadata"]
        heading = str(meta.get("topic") or "").strip()
        section = f", section: {heading}" if any(ch.isalpha() for ch in heading) else ""
        parts.append(f"[{i}] ({meta.get('filename', '')} {_pages(meta) or 'p.?'}{section}) {h['content']}")
    return "\n\n".join(parts)


def _answer(question_text: str, course_name: str, focus: str, syllabus: str, hits: list[dict]) -> tuple[str, dict, list[dict]]:
    """Decide relevance and generate the answer. Returns (relevance, model data, cited hits).

    grounded   -> answered only from the retrieved excerpts
    related    -> on the course/lecture topic but not in the notes; general answer
    irrelevant -> unrelated to the selected material; refused
    """
    context = _excerpts(hits)
    header = (
        f"COURSE: {course_name}\n"
        f"SELECTED LECTURE/TOPIC: {focus or '(whole course)'}\n"
        f"COURSE SYLLABUS: {syllabus or '(not available)'}\n\n"
        f"{question_text}\n"
    )
    excerpts = f"\nEXCERPTS:\n{context or '(no uploaded material matches this question)'}"

    verdict = llm.chat_json(CLASSIFY_SYSTEM, header + excerpts, temperature=0)
    verdict = verdict if isinstance(verdict, dict) else {}
    close_match = bool(hits) and min(h.get("distance", 9) for h in hits) <= CLOSE_MATCH_DISTANCE
    in_excerpts = bool(hits) and (verdict.get("in_excerpts") is True or close_match)
    on_topic = verdict.get("on_topic") is not False or close_match

    if in_excerpts:
        data = llm.chat_json(GROUNDED_SYSTEM, header + excerpts, temperature=0.2)
        data = data if isinstance(data, dict) else {}
        sources = []
        for n in data.get("sources") or []:
            try:
                idx = int(n) - 1
            except (TypeError, ValueError):
                continue
            if 0 <= idx < len(hits) and hits[idx] not in sources:
                sources.append(hits[idx])
        # Small models sometimes answer from a cited excerpt yet say found=false;
        # an answer that cites real excerpts counts as grounded.
        if str(data.get("paragraph") or "").strip() and (data.get("found") is not False or sources):
            if not sources:  # model forgot to cite: credit the closest excerpt
                sources = [min(hits, key=lambda h: h.get("distance", 9))]
            return "grounded", data, sources
        on_topic = True  # the material came up for this question, so it's at least related

    if not on_topic:
        return "irrelevant", {}, []

    data = llm.chat_json(RELATED_SYSTEM, header, temperature=0.3)
    return "related", data if isinstance(data, dict) else {}, []


def _answer_blocks(relevance: str, data: dict, sources: list[dict], focus: str, db: Db) -> tuple[list[dict], dict | None]:
    """Model reply -> UI blocks. Returns (blocks, primary cited hit or None)."""
    if relevance == "irrelevant":
        return [
            {"type": "heading", "text": "That’s outside your course material"},
            {"type": "paragraph", "text": (
                "Sorry, but that's way too irrelevant to your course material. Let's stick to the material content — "
                f"try asking something about {focus}."
            )},
        ], None

    blocks = [
        {"type": "heading", "text": str(data.get("heading") or "Here’s what your material says")[:200]},
        {"type": "paragraph", "text": str(data.get("paragraph") or data.get("answer") or "").strip()[:4000]},
    ]
    formula = data.get("formula")
    # Small models put plain sentences in "formula"; keep it only if it looks like maths.
    if isinstance(formula, dict) and re.search(r"[=<>+*/^∑√∂≤≥≈·−]", str(formula.get("expression") or "")):
        blocks.append({"type": "formula", "expression": str(formula["expression"])[:300], "legend": str(formula.get("legend") or "")[:300]})

    if relevance == "related":
        blocks.append({"type": "notice", "text": (
            f"This information isn’t present in your uploaded notes for {focus}. The explanation above is general "
            "background on the topic — check it against your lectures or ask your teacher."
        )})
        return blocks, None

    seen = set()
    for h in sources:
        material_id = h["metadata"].get("material_id")
        m = db.one("SELECT title, file_type FROM materials WHERE material_id = ?", material_id) or {}
        where = _pages(h["metadata"], m.get("file_type"))
        if (material_id, where) in seen or len(seen) >= MAX_CITATIONS:
            continue
        seen.add((material_id, where))
        title = m.get("title") or h["metadata"].get("filename")
        page = int(h["metadata"].get("start_page") or 0) or None
        blocks.append({
            "type": "citation",
            "label": f"{title}" + (f" · {where}" if where else ""),
            "material_id": str(material_id),
            "page": page if m.get("file_type") != "audio" else None,
            "end_page": (int(h["metadata"].get("end_page") or 0) or page) if m.get("file_type") != "audio" else None,
        })
    return blocks, sources[0]


def _urdu_blocks(
    relevance: str, data: dict, sources: list[dict], focus: str, db: Db, lang: str, question_en: str, hits: list[dict]
) -> tuple[list[dict], dict | None]:
    """Answer blocks for a Roman Urdu / Urdu question: Urdu explanation + English definition
    + how to answer it in a quiz or exam. The English answer is produced first (as usual)."""
    script = language.output_script(lang)
    text_dir = {"lang": "ur", "dir": "rtl"} if script == "urdu" else {"lang": "ur-Latn"}
    translation = {"type": "translation", "language": language.LABELS[lang], "text": question_en[:500]}
    if relevance == "irrelevant":
        r = language.refusal(script)
        return [translation, {"type": "heading", "text": r["heading"], **text_dir}, {"type": "paragraph", "text": r["text"], **text_dir}], None

    english, top = _answer_blocks(relevance, data, sources, focus, db)
    try:
        ur = language.to_urdu(question_en, relevance, data, _excerpts(sources or hits[:3]) if relevance == "grounded" else "", script)
    except HTTPException:
        log.exception("Urdu conversion failed; showing the English answer")
        return [translation, *english], top

    heading = next((b["text"] for b in english if b["type"] == "heading"), "")
    paragraph = next((b["text"] for b in english if b["type"] == "paragraph"), "")
    blocks = [
        translation,
        {"type": "heading", "text": (ur["heading"] or heading)[:200], **(text_dir if ur["heading"] else {})},
        {"type": "paragraph", "text": (ur["explanation"] or paragraph)[:4000], **(text_dir if ur["explanation"] else {})},
        *[b for b in english if b["type"] == "formula"],
    ]
    if ur["english_definition"]:
        blocks.append({
            "type": "definition",
            "label": "English definition — from your notes" if relevance == "grounded" else "English definition",
            "text": ur["english_definition"][:1000],
        })
    if ur["exam_answer"]:
        blocks.append({"type": "exam_answer", "label": "How to answer this in a quiz or exam", "text": ur["exam_answer"][:1500]})
    if relevance == "related":
        blocks.append({"type": "notice", "text": language.not_in_notes(script), **text_dir})
    blocks += [b for b in english if b["type"] == "citation"]
    return blocks, top


def _scope_payload(db: Db, topic_id: int | None) -> dict:
    """{lecture_id, topic_id, label} for a stored chat_history.topic_id."""
    if not topic_id:
        return {"lecture_id": None, "topic_id": None, "label": None}
    row = db.one(
        "SELECT t.topic_id, t.topic_name, t.week_no, p.topic_id AS parent_id, p.topic_name AS parent_name "
        "FROM topics t LEFT JOIN topics p ON p.topic_id = t.parent_topic_id WHERE t.topic_id = ?",
        topic_id,
    )
    if not row:
        return {"lecture_id": None, "topic_id": None, "label": None}
    if row["parent_id"]:
        return {"lecture_id": str(row["parent_id"]), "topic_id": str(row["topic_id"]), "label": f"{row['parent_name']} · {row['topic_name']}"}
    return {"lecture_id": str(row["topic_id"]), "topic_id": None, "label": f"Week {row['week_no']} · {row['topic_name']}"}


def _thread_filter(thread_id: str) -> tuple[str, list]:
    """WHERE fragment (after user_id) selecting one conversation."""
    if thread_id.startswith("legacy-"):
        course = thread_id.removeprefix("legacy-")
        if not course.isdigit():
            raise HTTPException(404, "Conversation not found.")
        return "((thread_id IS NULL AND ISNULL(course_id, 0) = ?) OR thread_id = ?)", [int(course), thread_id]
    return "thread_id = ?", [thread_id]


def _check_thread_id(thread_id: str) -> str:
    thread_id = (thread_id or "").strip()
    if thread_id and not THREAD_ID_RE.match(thread_id):
        raise HTTPException(422, "Invalid conversation id.")
    return thread_id


def _message_pair(row: dict) -> list[dict]:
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


# ----------------------------------------------------------------- endpoints


@router.get("/students/me/tutor/courses")
def tutor_courses(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    """Courses the student can ask about, each with its lectures (week modules) and topics."""
    courses = []
    for a in academic.student_allocations(db, user.id):
        courses.append({
            "id": str(a["course_id"]),
            "title": a["course_name"],
            "abbreviation": academic.abbreviation(a["course_name"]),
            "lectures": _lectures(academic.course_topics(db, a["course_id"], a["session_id"])),
            "student_materials": _upload_options(db, user.id, a["course_id"]),
        })
    return {"courses": courses}


@router.get("/students/me/tutor")
def conversation(
    course_id: str | None = Query(default=None),
    thread_id: str | None = Query(default=None),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    """One conversation (thread_id given) or an empty new chat for the course."""
    _ensure_schema(db)
    thread_id = _check_thread_id(thread_id or "")
    if not thread_id:
        course = _course_for(db, user, course_id)
        return {
            "course": {"id": str(course["course_id"]), "title": course["course_name"]},
            "thread_id": None,
            "scope": {**_scope_payload(db, None), "material_ids": []},
            "messages": [],
        }

    where, params = _thread_filter(thread_id)
    rows = db.all(
        f"SELECT TOP {HISTORY_LIMIT} * FROM chat_history WHERE user_id = ? AND {where} ORDER BY created_at DESC",
        user.id, *params,
    )
    if not rows:
        raise HTTPException(404, "Conversation not found.")
    rows.reverse()
    course = _course_for(db, user, rows[-1].get("course_id") or course_id)
    return {
        "course": {"id": str(course["course_id"]), "title": course["course_name"]},
        "thread_id": thread_id,
        "scope": {
            **_scope_payload(db, rows[-1].get("topic_id")),
            "material_ids": [str(i) for i in _id_list(rows[-1].get("selected_material_ids"))],
        },
        "messages": [m for r in rows for m in _message_pair(r)],
    }


@router.get("/students/me/tutor/threads")
def threads(
    course_id: str | None = Query(default=None),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    """Past conversations, newest first."""
    _ensure_schema(db)
    course_filter = " AND course_id = ?" if course_id and course_id.isdigit() else ""
    params = [user.id] + ([int(course_id)] if course_filter else [])
    rows = db.all(
        f"""
        WITH t AS (
            SELECT chat_id, course_id, topic_id, user_message, attachment_name, created_at,
                   {THREAD_KEY_SQL} AS tid,
                   ROW_NUMBER() OVER (PARTITION BY {THREAD_KEY_SQL} ORDER BY created_at, chat_id) AS rn,
                   ROW_NUMBER() OVER (PARTITION BY {THREAD_KEY_SQL} ORDER BY created_at DESC, chat_id DESC) AS rn_last,
                   COUNT(*) OVER (PARTITION BY {THREAD_KEY_SQL}) AS n,
                   MAX(created_at) OVER (PARTITION BY {THREAD_KEY_SQL}) AS last_at
            FROM chat_history WHERE user_id = ?{course_filter}
        )
        SELECT TOP {THREAD_LIST_LIMIT} f.tid, f.course_id, f.user_message, f.attachment_name, f.n, f.last_at,
               l.topic_id AS last_topic_id, c.course_name
        FROM t f
        JOIN t l ON l.tid = f.tid AND l.rn_last = 1
        LEFT JOIN courses c ON c.course_id = f.course_id
        WHERE f.rn = 1
        ORDER BY f.last_at DESC
        """,
        *params,
    )
    items = []
    for r in rows:
        question = r["user_message"] or ""
        if not question or question.startswith("[attachment]"):
            question = f"Image: {r['attachment_name']}" if r.get("attachment_name") else "Image question"
        items.append({
            "id": r["tid"],
            "title": question[:120],
            "course": {"id": str(r["course_id"]) if r["course_id"] else None, "title": r.get("course_name") or ""},
            "scope": _scope_payload(db, r.get("last_topic_id")),
            "message_count": r["n"] * 2,
            "updated_at": r["last_at"],
        })
    return {"threads": items}


@router.delete("/students/me/tutor/threads/{thread_id}")
def delete_thread(thread_id: str, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    _ensure_schema(db)
    thread_id = _check_thread_id(thread_id)
    where, params = _thread_filter(thread_id)
    removed = db.execute(f"DELETE FROM chat_history WHERE user_id = ? AND {where}", user.id, *params)
    if not removed:
        raise HTTPException(404, "Conversation not found.")
    return {"ok": True}


@router.post("/students/me/tutor/messages")
async def send(
    course_id: str = Form(""),
    text: str = Form(""),
    thread_id: str = Form(""),
    lecture_id: str = Form(""),
    topic_id: str = Form(""),
    material_ids: str = Form(""),  # comma-separated student uploads to include in the search
    files: list[UploadFile] = File(default=[]),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    _ensure_schema(db)
    course = _course_for(db, user, course_id)
    thread_id = _check_thread_id(thread_id) or uuid.uuid4().hex
    scope = _resolve_scope(db, course, lecture_id, topic_id)
    selected_uploads = _selected_uploads(db, user.id, course["course_id"], material_ids)
    question = text.strip()

    # Attachments:
    #   image -> OCR text (Docling) + a description of the picture/diagram (vision model)
    #   voice -> the spoken question is written down with Whisper and used as the question
    attachment = None
    ocr_text = ""
    image_description = ""
    for f in files[:1]:
        ext = Path(f.filename or "").suffix.lower()
        if (f.content_type or "").startswith("video/"):
            raise HTTPException(422, media.VIDEO_NOT_ALLOWED)
        is_audio = ext in AUDIO_EXT or (f.content_type or "").startswith("audio/")
        if ext not in IMAGE_EXT and not is_audio:
            raise HTTPException(422, "The tutor accepts images (photos, screenshots, handwritten notes), voice questions and text.")
        data = await f.read()
        if len(data) > 15 * 1024 * 1024:
            raise HTTPException(413, "Attachments must be under 15 MB.")
        name = f"{uuid.uuid4().hex[:12]}{ext or '.webm'}"
        path = settings.upload_dir / "chat" / name
        path.write_bytes(data)
        if is_audio and media.is_video(path):
            path.unlink(missing_ok=True)
            raise HTTPException(422, media.VIDEO_NOT_ALLOWED)
        attachment = {"url": f"chat/{name}", "name": f.filename or name, "kind": "audio" if is_audio else "image"}
        if is_audio:
            try:
                spoken = media.transcribe(path, to_english=False)
            except Exception:  # noqa: BLE001
                log.exception("Transcription failed for a voice question")
                raise HTTPException(422, "Couldn't understand the recording. Please try again or type your question.")
            if spoken["duration"] > MAX_VOICE_SECONDS:
                raise HTTPException(422, f"Voice questions can be up to {MAX_VOICE_SECONDS // 60} minutes long.")
            if not spoken["text"]:
                raise HTTPException(422, "No speech was heard in the recording. Please try again.")
            # Urdu speech is written down in Urdu script by Whisper; voice questions are
            # shown (and answered) in Roman Urdu, so convert it first.
            said = language.to_roman_urdu(spoken["text"]) if spoken["language"] == "ur" else spoken["text"]
            # Typed text (if any) + what was said; the language step below handles Urdu.
            question = f"{question} {said}".strip()
        else:
            try:
                blocks = ingestion.extract_blocks(path)
                ocr_text = " ".join(b["text"] for b in blocks)[:3000]
            except Exception:  # noqa: BLE001
                log.exception("OCR failed for tutor attachment")
            image_description = media.describe_image(path)[:2000]
    if not question and not ocr_text and not image_description:
        raise HTTPException(422, "Type a question or attach a readable image.")

    # Language first: Roman Urdu / Urdu questions are translated to English before
    # searching the notes, because the course material is in English.
    if question and not language.is_supported(question):
        raise HTTPException(422, language.ONLY_ENGLISH_URDU)
    lang = language.detect(question) if question else language.ENGLISH
    question_en = language.to_english(question, lang) if lang != language.ENGLISH else question

    # Retrieval over the teachers' materials of the course, narrowed to the chosen
    # lecture/topic: materials linked to it, plus ones not linked to any lecture.
    # Student uploads are added only when the student picked them.
    material_ids = academic.visible_material_ids(db, user.id, course["course_id"], teacher_only=True)
    if material_ids and scope["topic_ids"]:
        marks = ",".join("?" * len(scope["topic_ids"]))
        linked = {
            r["material_id"]
            for r in db.all(f"SELECT material_id FROM materials WHERE topic_id IS NULL OR topic_id IN ({marks})", *scope["topic_ids"])
        }
        scoped = [m for m in material_ids if m in linked]
        if scoped:
            material_ids = scoped
    material_ids += [m for m in selected_uploads if m not in material_ids]

    focus_parts = []
    if scope["lecture"]:
        focus_parts.append(f"Week {scope['lecture']['week_no']}: {scope['lecture']['topic_name']}")
    if scope["topic"]:
        focus_parts.append(scope["topic"]["topic_name"])
    focus = " > ".join(focus_parts)

    query = " ".join(x for x in (question_en, ocr_text[:500], image_description[:300], (scope["topic"] or scope["lecture"] or {}).get("topic_name")) if x)
    hits = []
    if material_ids:
        import vector_db  # Backend/vector_db.py

        hits = vector_db.search_materials(query, material_ids, top_k=6)
        if hits:  # drop excerpts far weaker than the best match; they only add noise
            best = min(h["distance"] for h in hits)
            hits = [h for h in hits if h["distance"] <= best + RELATIVE_DISTANCE_CUTOFF]
        _attach_chunk_rows(db, hits)

    question_text = (
        (f"STUDENT QUESTION: {question_en}\n" if question else "STUDENT QUESTION: Explain the attached image.\n")
        + (f"TEXT READ FROM THE STUDENT'S ATTACHED IMAGE:\n{ocr_text}\n" if ocr_text else "")
        + (f"DESCRIPTION OF THE STUDENT'S ATTACHED IMAGE:\n{image_description}\n" if image_description else "")
    )
    relevance, data, sources = _answer(question_text, course["course_name"], focus, _syllabus(scope["topics"]), hits)
    log.info("tutor answer relevance=%s hits=%s language=%s", relevance, len(hits), lang)
    if lang == language.ENGLISH:
        blocks, top = _answer_blocks(relevance, data, sources, focus or course["course_name"], db)
    else:  # convert the English answer to Urdu before showing it
        blocks, top = _urdu_blocks(relevance, data, sources, focus or course["course_name"], db, lang, question_en, hits)

    material_id = top["metadata"]["material_id"] if top else None
    page = int(top["metadata"].get("start_page") or 0) if top else None
    chunk_id = (top.get("chunk_id") or db.scalar(
        "SELECT chunk_id FROM document_chunks WHERE material_id = ? AND chunk_index = ?",
        material_id, top["metadata"].get("chunk_index"),
    )) if top else None
    chat_id = db.insert(
        "INSERT INTO chat_history (user_id, material_id, source_chunk_id, citation_page, user_message, ai_response, course_id, "
        "attachment_url, attachment_name, attachment_kind, thread_id, topic_id, question_language, question_en, selected_material_ids) "
        "OUTPUT INSERTED.chat_id VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        user.id, material_id, chunk_id, page or None, question or "[attachment]", json.dumps(blocks, ensure_ascii=False),
        course["course_id"], attachment["url"] if attachment else None, attachment["name"] if attachment else None,
        attachment["kind"] if attachment else None, thread_id, scope["stored_id"], lang,
        question_en if lang != language.ENGLISH else None, ",".join(map(str, selected_uploads)) or None,
    )
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, material_id, activity, seconds) VALUES (?, ?, ?, 'tutor', 60)",
        user.id, course["course_id"], material_id,
    )
    row = db.one("SELECT * FROM chat_history WHERE chat_id = ?", chat_id)
    return {"thread_id": thread_id, "messages": _message_pair(row)}


@router.get("/tutor/attachments/{chat_id}")
def attachment(chat_id: int, user: CurrentUser = Depends(current_user_or_query_token), db: Db = Depends(get_db)):
    row = db.one("SELECT attachment_url FROM chat_history WHERE chat_id = ? AND user_id = ?", chat_id, user.id)
    if not row or not row["attachment_url"]:
        raise HTTPException(404, "Attachment not found.")
    path = (settings.upload_dir / row["attachment_url"]).resolve()
    if settings.upload_dir.resolve() not in path.parents or not path.exists():
        raise HTTPException(404, "Attachment not found.")
    return FileResponse(path, content_disposition_type="inline")
