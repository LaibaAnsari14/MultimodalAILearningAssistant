"""Exam preparation for students (default mid-term weeks 1-8, final weeks 9 to the last teaching week;
the course's teachers can change the weeks).

The screen shows the student's own lectures for the exam weeks, which topics
every teacher of the course has taught (common topics) plus the topics teachers
included / minus those they excluded (exam topics), the lecture materials for the
exam topics from all teachers, and student uploads of the exam weeks.

The student ticks the week materials to revise from; the exam summary, quiz and
flashcards are generated from all chunks of the selected materials. Without a
selection they are built only from the exam topics (the original behaviour).
Student uploads are never used unless selected (private ones only by their owner).
See app/services/exam.py for the rules.
"""

import json

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from ..db import Db, get_db
from ..security import CurrentUser, require_student
from ..services import academic, exam, llm
from .practice import (
    CATEGORY_HINTS, GROUNDED, SECONDS_PER_QUESTION, _chunks, _generate_questions, _strs, generate_flashcards,
    material_topics, save_deck,
)

router = APIRouter(prefix="/students/me/exam-prep", tags=["exam-prep"])

SUMMARY_CONTEXT_CHARS = 10000


def _allocation(db: Db, user: CurrentUser, course_id: str | int | None) -> dict:
    allocations = academic.student_allocations(db, user.id)
    if not allocations:
        raise HTTPException(404, "You are not enrolled in any course yet.")
    if course_id is not None and str(course_id).isdigit():
        match = next((a for a in allocations if a["course_id"] == int(course_id)), None)
        if not match:
            raise HTTPException(404, "You are not enrolled in this course.")
        return match
    return allocations[0]


def _context(db: Db, a: dict, exam_type: str | None) -> tuple[dict, dict]:
    session = academic.get_session(db, a["session_id"])
    window = exam.exam_window(session, exam_type, db, a["course_id"])
    return window, exam.coverage(db, a["course_id"], a["session_id"], window)


def _exam_materials(db: Db, user: CurrentUser, a: dict, window: dict, cov: dict) -> tuple[list[int], list[int], list[dict]]:
    """(own lecture ids, all teachers' exam material ids, student uploads of the exam weeks)."""
    # 1) The student's own lectures in the exam (their section's teacher materials): the
    #    exam weeks plus lectures of other weeks that teachers added to the exam.
    added = [l["id"] for l in cov["lectures"] if not l["in_window"]]
    added_sql = f" OR m.topic_id IN ({','.join('?' * len(added))})" if added else ""
    own_ids = [
        r["material_id"]
        for r in db.all(
            f"SELECT m.material_id FROM materials m JOIN topics tp ON tp.topic_id = m.topic_id WHERE {academic.STUDENT_VISIBLE_SQL} "
            f"AND {academic.TEACHER_UPLOAD_SQL} AND (tp.week_no BETWEEN ? AND ?{added_sql})",
            a["allocation_id"], a["offered_id"], user.id, window["from_week"], window["to_week"], *added,
        )
    ]
    # 2) Lecture materials for the exam topics, from every teacher of the course.
    common_ids = exam.exam_material_ids(db, a["course_id"], a["session_id"], cov)
    # 3) Student uploads of the exam weeks (own uploads + classmates' approved public ones).
    uploads = academic.student_upload_options(db, user.id, a["course_id"], (window["from_week"], window["to_week"]))
    return own_ids, common_ids, uploads


def _generation_chunks(db: Db, user: CurrentUser, a: dict, window: dict, cov: dict, material_ids: list[str]) -> tuple[list[dict], list[int]]:
    """Chunks to generate from + the selected material ids (empty = exam topics only)."""
    wanted = list(dict.fromkeys(int(m) for m in material_ids if str(m).isdigit()))
    if not wanted:
        return _common_chunks_or_fail(db, a, cov), []
    own_ids, common_ids, uploads = _exam_materials(db, user, a, window, cov)
    allowed = set(own_ids) | set(common_ids) | {u["material_id"] for u in uploads}
    if any(m not in allowed for m in wanted):
        raise HTTPException(404, "One of the selected materials isn't part of this exam or isn't available to you.")
    chunks = _chunks(db, wanted)
    if not chunks:
        raise HTTPException(422, "The selected materials have no processed text yet. Try again once they finish processing.")
    return chunks, wanted


def _deck_title(a: dict, window: dict) -> str:
    return f"{academic.abbreviation(a['course_name'])} {'Mid-term' if window['exam'] == 'mids' else 'Final'} Prep Flashcards"


def _material_rows(db: Db, ids: list[int]) -> list[dict]:
    if not ids:
        return []
    id_list = ",".join(str(int(i)) for i in ids)
    return db.all(
        academic.MATERIAL_SELECT.replace("FROM materials m", ", tp.week_no AS topic_week FROM materials m")
        + f" LEFT JOIN topics tp ON tp.topic_id = m.topic_id WHERE m.material_id IN ({id_list}) "
        "ORDER BY COALESCE(m.week_no, tp.week_no), m.upload_date"
    )


@router.get("")
def overview(
    course_id: str | None = Query(default=None),
    exam_type: str | None = Query(default=None, alias="exam", pattern="^(mids|finals)$"),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    """Everything the Exam Preparation screen shows for one course and exam."""
    a = _allocation(db, user, course_id)
    window, cov = _context(db, a, exam_type)

    own_ids, common_ids, uploads = _exam_materials(db, user, a, window, cov)
    lecture_status = {l["id"]: l["status"] for l in cov["lectures"]}

    def item(r: dict) -> dict:
        return {
            **academic.material_item(r, user.id),
            "week_no": r.get("week_no") or r.get("topic_week"),
            "coverage": lecture_status.get(r.get("topic_id"), "none"),
            "from_my_section": r["material_id"] in own_ids,
        }

    summaries = db.all(
        "SELECT TOP 10 exam_summary_id, generated_at FROM exam_summaries WHERE user_id = ? AND course_id = ? AND exam_type = ? "
        "ORDER BY generated_at DESC",
        user.id, a["course_id"], window["exam"],
    )
    quizzes = db.all(
        """
        SELECT TOP 10 q.quiz_id, q.title, q.total_questions, qa.total_score, qa.finished_at, q.created_at
        FROM quizzes q JOIN quiz_attempts qa ON qa.quiz_id = q.quiz_id AND qa.student_id = ?
        WHERE q.created_by = ? AND q.course_id = ? AND q.exam_type = ?
        ORDER BY q.created_at DESC
        """,
        user.id, user.id, a["course_id"], window["exam"],
    )
    decks = db.all(
        "SELECT TOP 10 d.deck_id, d.created_at, (SELECT COUNT(*) FROM flashcards f WHERE f.deck_id = d.deck_id) AS cards "
        "FROM flashcard_decks d WHERE d.user_id = ? AND d.title = ? ORDER BY d.created_at DESC",
        user.id, _deck_title(a, window),
    )
    return {
        "courses": [
            {"id": str(x["course_id"]), "title": x["course_name"], "abbreviation": academic.abbreviation(x["course_name"])}
            for x in academic.student_allocations(db, user.id)
        ],
        "course": {"id": str(a["course_id"]), "title": a["course_name"], "code": a["course_code"], "section": a["section_name"]},
        **window,
        **exam.coverage_payload(cov),
        "my_lectures": [item(r) for r in _material_rows(db, own_ids)],
        "common_materials": [item(r) for r in _material_rows(db, common_ids)],
        "student_uploads": [item(r) for r in uploads],
        "decks": [{"id": str(d["deck_id"]), "cards": d["cards"], "created_at": d["created_at"]} for d in decks],
        "summaries": [{"id": str(s["exam_summary_id"]), "created_at": s["generated_at"]} for s in summaries],
        "quizzes": [
            {"id": str(q["quiz_id"]), "title": q["title"], "total": q["total_questions"],
             "score": int(q["total_score"] or 0) if q["finished_at"] else None, "finished": q["finished_at"] is not None,
             "created_at": q["created_at"]}
            for q in quizzes
        ],
    }


def _common_chunks_or_fail(db: Db, a: dict, cov: dict) -> list[dict]:
    if not cov["exam_unit_ids"]:
        raise HTTPException(
            422, "This exam has no topics yet: your teachers haven't all marked a topic of these weeks as taught, or haven't added any."
        )
    chunks = exam.exam_chunks(db, exam.exam_material_ids(db, a["course_id"], a["session_id"], cov), cov)
    if not chunks:
        raise HTTPException(422, "There is no processed lecture material for the exam topics yet.")
    return chunks


# ----------------------------------------------------------------- summaries


class ExamIn(BaseModel):
    course_id: str
    exam: str = Field(pattern="^(mids|finals)$")
    # Ticked week materials; empty = the exam topics of every teacher's lectures.
    material_ids: list[str] = Field(default_factory=list, max_length=100)


@router.post("/summaries")
def create_summary(body: ExamIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = _allocation(db, user, body.course_id)
    window, cov = _context(db, a, body.exam)
    chunks, selected = _generation_chunks(db, user, a, window, cov, body.material_ids)
    titles = [r["title"] for r in _material_rows(db, selected)]
    if selected:
        topic_ids = sorted({c["topic_id"] for c in chunks if c.get("topic_id")})
        topics = _topic_names(db, topic_ids) or titles
        topic_line = f"Selected materials: {'; '.join(titles)[:800]}\nTopics in them: {'; '.join(topics)[:1500]}"
    else:
        topic_ids = cov["exam_unit_ids"]
        topics = exam.exam_topic_names(db, cov)
        topic_line = f"Topics taught by every teacher (the exam will focus on these): {'; '.join(topics)[:1500]}"
    context = llm.build_context(chunks, SUMMARY_CONTEXT_CHARS)

    data = llm.chat_json(
        GROUNDED,
        f"""Course: {a['course_name']}
Exam: {window['label']} (weeks {window['from_week']}-{window['to_week']})
{topic_line}

Write an exam revision summary of these topics. Return JSON with exactly these keys:
"overview": 2-3 sentences on what the exam topics are about,
"topics": list of objects {{"name": topic name from the material, "points": 2-4 short key points from the material}},
"key_definitions": list of up to 6 strings "Term — definition as written in the material",
"formulas": list of up to 3 objects {{"expression": "...", "note": "one short line"}} (empty list if the material has none),
"exam_tips": list of 2-4 short tips on how to answer exam questions on these topics,
"likely_questions": list of 3-5 exam-style questions a teacher could ask from this material

COURSE MATERIAL:
{context}""",
    )
    data = data if isinstance(data, dict) else {}
    content = {
        "overview": str(data.get("overview") or "").strip()[:1500],
        "topics": [
            {"name": str(t.get("name") or "").strip()[:150], "points": _strs(t.get("points"), 5)}
            for t in (data.get("topics") or []) if isinstance(t, dict) and str(t.get("name") or "").strip()
        ][:15],
        "key_definitions": _strs(data.get("key_definitions"), 8),
        "formulas": [
            {"expression": str(f["expression"])[:200], "note": str(f.get("note") or "")[:200]}
            for f in (data.get("formulas") or []) if isinstance(f, dict) and f.get("expression")
        ][:4],
        "exam_tips": _strs(data.get("exam_tips"), 5),
        "likely_questions": _strs(data.get("likely_questions"), 6),
        "common_topics": topics,
        "materials": titles,
        "exam": window["exam"], "label": window["label"], "from_week": window["from_week"], "to_week": window["to_week"],
    }
    if not content["overview"] and not content["topics"]:
        raise HTTPException(502, "The AI couldn't write a summary from this material. Please try again.")

    summary_id = db.insert(
        "INSERT INTO exam_summaries (user_id, course_id, session_id, exam_type, topic_ids, content) "
        "OUTPUT INSERTED.exam_summary_id VALUES (?, ?, ?, ?, ?, ?)",
        user.id, a["course_id"], a["session_id"], window["exam"], json.dumps(topic_ids),
        json.dumps(content, ensure_ascii=False),
    )
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, activity, seconds) VALUES (?, ?, 'exam_summary', 60)",
        user.id, a["course_id"],
    )
    return {"id": str(summary_id)}


@router.get("/summaries/{summary_id}")
def get_summary(summary_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    s = db.one(
        "SELECT s.exam_summary_id, s.content, s.generated_at, s.course_id, c.course_name FROM exam_summaries s "
        "JOIN courses c ON c.course_id = s.course_id WHERE s.exam_summary_id = ? AND s.user_id = ?",
        summary_id, user.id,
    )
    if not s:
        raise HTTPException(404, "Summary not found.")
    return {
        "id": str(s["exam_summary_id"]),
        "course": {"id": str(s["course_id"]), "title": s["course_name"]},
        "created_at": s["generated_at"],
        **json.loads(s["content"]),
    }


# ----------------------------------------------------------------- quizzes


class ExamQuizIn(ExamIn):
    count: int = Field(default=10, ge=3, le=20)
    difficulty: str = Field(default="easy", pattern="^(easy|challenging)$")
    question_type: str = Field(default="mcq", pattern="^(mcq|true_false)$")


@router.post("/quizzes")
def create_quiz(body: ExamQuizIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    """Builds a normal quiz (played on the usual quiz screens) from the exam topics only."""
    a = _allocation(db, user, body.course_id)
    window, cov = _context(db, a, body.exam)
    chunks, selected = _generation_chunks(db, user, a, window, cov, body.material_ids)
    questions = _generate_questions(chunks, body.count, body.difficulty, body.question_type)
    if not questions:
        raise HTTPException(502, "The AI couldn't create questions from this material. Please try again.")

    topic_ids = set(cov["exam_unit_ids"]) | {c["topic_id"] for c in chunks if c.get("topic_id")}
    topic_ids |= {t for t in material_topics(db, selected).values() if t}
    marks = ",".join("?" * len(topic_ids))
    common_topics = db.all(f"SELECT topic_id, topic_name FROM topics WHERE topic_id IN ({marks})", *topic_ids) if topic_ids else []

    def topic_for(name: str) -> int | None:
        n = name.lower()
        for t in common_topics:
            tn = t["topic_name"].lower()
            if n in tn or tn in n:
                return t["topic_id"]
        return None

    title = f"{academic.abbreviation(a['course_name'])} {'Mid-term' if window['exam'] == 'mids' else 'Final'} Prep Quiz"
    quiz_id = db.insert(
        "INSERT INTO quizzes (course_code, title, total_questions, difficulty_level, quiz_type, created_by, material_id, "
        "course_id, topic_id, time_limit_seconds, exam_type) OUTPUT INSERTED.quiz_id VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)",
        a["course_code"], title, len(questions), body.difficulty, body.question_type, user.id,
        selected[0] if len(selected) == 1 else None, a["course_id"],
        len(questions) * SECONDS_PER_QUESTION, window["exam"],
    )
    for pos, q in enumerate(questions):
        qid = db.insert(
            "INSERT INTO quiz_questions (quiz_id, question_text, position, topic_label, topic_id, difficulty) "
            "OUTPUT INSERTED.question_id VALUES (?, ?, ?, ?, ?, ?)",
            quiz_id, q["text"], pos, q["topic"], topic_for(q["topic"]), q["difficulty"],
        )
        for i, opt in enumerate(q["options"]):
            db.execute("INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)", qid, opt, 1 if i == q["answer"] else 0)
    db.execute(
        "INSERT INTO quiz_attempts (student_id, quiz_id, total_score, started_at, difficulty_label) VALUES (?, ?, 0, SYSDATETIME(), ?)",
        user.id, quiz_id, "Hard" if body.difficulty == "challenging" else "Medium",
    )
    return {"id": str(quiz_id)}


# ----------------------------------------------------------------- flashcards


def _topic_names(db: Db, topic_ids: list[int]) -> list[str]:
    if not topic_ids:
        return []
    marks = ",".join("?" * len(topic_ids))
    return [r["topic_name"] for r in db.all(f"SELECT topic_name FROM topics WHERE topic_id IN ({marks}) ORDER BY week_no, topic_id", *topic_ids)]


class ExamFlashcardsIn(ExamIn):
    count: int = Field(default=15, ge=5, le=30)
    categories: list[str] = Field(default_factory=lambda: ["concepts", "exam"])


@router.post("/flashcards")
def create_flashcards(body: ExamFlashcardsIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    """A flashcard deck (studied on the normal flashcard screen) from the selected
    week materials, or from the exam topics when nothing is selected."""
    a = _allocation(db, user, body.course_id)
    window, cov = _context(db, a, body.exam)
    chunks, selected = _generation_chunks(db, user, a, window, cov, body.material_ids)
    categories = [c for c in body.categories if c in CATEGORY_HINTS] or ["concepts"]
    cards = generate_flashcards(db, chunks, categories, body.count)
    if not cards:
        raise HTTPException(502, "The AI couldn't create flashcards from this material. Please try again.")
    deck_id = save_deck(
        db, user.id, a["course_id"], selected[0] if len(selected) == 1 else None, _deck_title(a, window), categories, cards
    )
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, activity, seconds) VALUES (?, ?, 'flashcards', 60)",
        user.id, a["course_id"],
    )
    return {"id": str(deck_id)}
