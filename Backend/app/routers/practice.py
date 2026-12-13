"""Practice: catalog, history, AI summaries, adaptive quizzes, flashcard decks."""

import json
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator

from ..db import Db, get_db
from ..security import CurrentUser, require_student
from ..services import academic, llm
from ..services.notify import notify

router = APIRouter(prefix="/students/me", tags=["practice"])

SECONDS_PER_QUESTION = 48
GROUNDED = (
    "You are CurioCortex, a university study assistant. Use ONLY the course material provided. "
    "If something is not in the material, leave it out. Reply with valid JSON only."
)


# ----------------------------------------------------------------- helpers


def _student_material(db: Db, user: CurrentUser, material_id: int) -> dict:
    if not academic.can_access_material(db, user, material_id):
        raise HTTPException(404, "Material not found.")
    m = db.one(academic.MATERIAL_SELECT + " WHERE m.material_id = ?", material_id)
    if m["processing_status"] != "indexed":
        raise HTTPException(409, "This material is still being processed. Try again in a moment.")
    return m


def _chunks(db: Db, material_ids: list[int], topic_id: int | None = None) -> list[dict]:
    if not material_ids:
        return []
    ids = ",".join(str(int(i)) for i in material_ids)
    sql = f"SELECT chunk_text AS text, page_number AS page, section_heading AS heading, material_id FROM document_chunks WHERE material_id IN ({ids})"
    params: list = []
    if topic_id:
        topic = db.one("SELECT topic_name FROM topics WHERE topic_id = ?", topic_id)
        sql += " AND (topic_id = ? OR topic_id IN (SELECT topic_id FROM topics WHERE parent_topic_id = ?) OR section_heading LIKE ?)"
        params += [topic_id, topic_id, f"%{topic['topic_name'] if topic else ''}%"]
    return db.all(sql + " ORDER BY material_id, chunk_index", *params)


def _strs(value, limit: int) -> list[str]:
    if not isinstance(value, list):
        return []
    out = []
    for v in value:
        if isinstance(v, dict):
            v = " — ".join(str(x) for x in v.values() if x)
        v = str(v).strip()
        if v:
            out.append(v[:300])
    return out[:limit]


def _short_title(title: str) -> str:
    return re.sub(r"^Lecture\s*\d+\s*[-—–]\s*", "", title).strip() or title


# ----------------------------------------------------------------- catalog + history


@router.get("/practice/catalog")
def catalog(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    allocations = academic.student_allocations(db, user.id)
    materials = []
    for a in allocations:
        rows = db.all(
            f"SELECT m.material_id, m.title FROM materials m WHERE {academic.STUDENT_VISIBLE_SQL} "
            "AND m.processing_status = 'indexed' "
            "AND EXISTS (SELECT 1 FROM document_chunks dc WHERE dc.material_id = m.material_id) ORDER BY m.upload_date DESC",
            a["allocation_id"], a["offered_id"], user.id,
        )
        materials += [{"id": str(r["material_id"]), "title": r["title"], "course_id": str(a["course_id"])} for r in rows]
    return {"courses": [{"id": str(a["course_id"]), "title": a["course_name"]} for a in allocations], "materials": materials}


@router.get("/practice/history")
def history(user: CurrentUser = Depends(require_student), db: Db = Depends(get_db),
            difficulty_level: str | None = None, quiz_type: str | None = None):
    quiz_filters = []
    quiz_params = [user.id]
    if difficulty_level is not None:
        difficulty_level = QuizIn.normalize_difficulty(difficulty_level)
        if difficulty_level not in {"easy", "challenging"}:
            raise HTTPException(422, "Unsupported quiz difficulty.")
        quiz_filters.append(" AND q.difficulty_level = ?")
        quiz_params.append(difficulty_level)
    if quiz_type is not None:
        quiz_type = quiz_type.strip().lower()
        if quiz_type not in {"mcq", "true_false"}:
            raise HTTPException(422, "Unsupported quiz type.")
        quiz_filters.append(" AND q.quiz_type = ?")
        quiz_params.append(quiz_type)
    summaries = db.all(
        "SELECT s.summary_id, s.generated_at, m.title FROM summaries s JOIN materials m ON m.material_id = s.material_id "
        "WHERE s.user_id = ? ORDER BY s.generated_at DESC",
        user.id,
    )
    quizzes = db.all(
        "SELECT q.quiz_id, q.title, q.total_questions, qa.attempt_id, q.difficulty_level, q.quiz_type, qa.total_score, qa.started_at, qa.finished_at FROM quiz_attempts qa "
        "JOIN quizzes q ON q.quiz_id = qa.quiz_id WHERE qa.student_id = ?"
        + "".join(quiz_filters) + " ORDER BY COALESCE(qa.finished_at, qa.started_at) DESC, qa.attempt_id DESC",
        *quiz_params,
    )
    decks = db.all(
        "SELECT d.deck_id, d.title, d.created_at, (SELECT COUNT(*) FROM flashcards f WHERE f.deck_id = d.deck_id) AS cards "
        "FROM flashcard_decks d WHERE d.user_id = ? ORDER BY d.created_at DESC",
        user.id,
    )
    exam_summaries = db.all(
        "SELECT s.exam_summary_id, s.exam_type, s.generated_at, c.course_name FROM exam_summaries s "
        "JOIN courses c ON c.course_id = s.course_id WHERE s.user_id = ? "
        "ORDER BY s.generated_at DESC",
        user.id,
    )
    items = (
        [{"id": str(s["summary_id"]), "kind": "summary", "title": s["title"], "score": None, "total": None, "created_at": s["generated_at"]} for s in summaries]
        + [{"id": str(s["exam_summary_id"]), "kind": "exam_summary",
            "title": f"{academic.abbreviation(s['course_name'])} {'mid-term' if s['exam_type'] == 'mids' else 'final'} exam summary",
            "score": None, "total": None, "created_at": s["generated_at"]} for s in exam_summaries]
        + [{"id": str(q["quiz_id"]), "kind": "quiz", "attempt_id": q["attempt_id"],
            "difficulty_level": q["difficulty_level"], "quiz_type": q["quiz_type"], "title": re.sub(r"\s+Quiz$", "", q["title"]), "score": int(q["total_score"] or 0) if q["finished_at"] else None,
            "total": q["total_questions"], "created_at": q["finished_at"] or q["started_at"]} for q in quizzes]
        + [{"id": str(d["deck_id"]), "kind": "flashcards", "title": d["title"], "score": None, "total": d["cards"], "created_at": d["created_at"]} for d in decks]
    )
    return sorted(items, key=lambda i: str(i["created_at"] or ""), reverse=True)


# ----------------------------------------------------------------- summaries


class SummaryIn(BaseModel):
    material_id: str
    style: str = Field(pattern="^(short|detailed)$")


@router.post("/summaries")
def create_summary(body: SummaryIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    m = _student_material(db, user, int(body.material_id))
    detailed = body.style == "detailed"
    context = llm.build_context(_chunks(db, [m["material_id"]]), 9000 if detailed else 5000)
    if not context:
        raise HTTPException(422, "This material has no readable text to summarise.")

    data = llm.chat_json(
        GROUNDED,
        f"""Material title: {m['title']}
Write a {'detailed' if detailed else 'short'} study summary. Return JSON with exactly these keys:
"overview": {'3-4' if detailed else '2'} sentences,
"key_concepts": list of {'5-7' if detailed else '3'} strings in the form "Concept — short explanation",
"formula": {{"expression": "...", "note": "one short line"}} or null if the material has no formula,
"exam_tip": {'one sentence' if detailed else 'null'},
"important_points": list of 2-4 short strings,
"examples": {'list of up to 2 objects {"title": "...", "lines": ["...", "..."]} taken from the material (empty list if none)' if detailed else 'empty list'}

COURSE MATERIAL:
{context}""",
    )
    formula = data.get("formula") if isinstance(data.get("formula"), dict) and data["formula"].get("expression") else None
    content = {
        "overview": str(data.get("overview") or "").strip()[:1500],
        "key_concepts": _strs(data.get("key_concepts"), 8),
        "formula": {"expression": str(formula["expression"])[:200], "note": str(formula.get("note") or "")[:200]} if formula else None,
        "exam_tip": (str(data.get("exam_tip")).strip()[:400] or None) if detailed and data.get("exam_tip") else None,
        "important_points": _strs(data.get("important_points"), 5),
        "examples": [
            {"title": str(e.get("title") or f"Example {i + 1}")[:120], "lines": _strs(e.get("lines"), 4)}
            for i, e in enumerate(data.get("examples") or []) if isinstance(e, dict)
        ][:3] if detailed else [],
    }
    summary_id = db.insert(
        "INSERT INTO summaries (user_id, material_id, summary_type, content) OUTPUT INSERTED.summary_id VALUES (?, ?, ?, ?)",
        user.id, m["material_id"], body.style, json.dumps(content, ensure_ascii=False),
    )
    course = academic.material_course(db, m["material_id"])
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, material_id, activity, seconds) VALUES (?, ?, ?, 'summary', 60)",
        user.id, course["course_id"] if course else None, m["material_id"],
    )
    return {"id": str(summary_id)}


@router.get("/summaries/{summary_id}")
def get_summary(summary_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    s = db.one(
        "SELECT s.summary_id, s.summary_type, s.content, m.material_id, m.title FROM summaries s "
        "JOIN materials m ON m.material_id = s.material_id WHERE s.summary_id = ? AND s.user_id = ?",
        summary_id, user.id,
    )
    if not s:
        raise HTTPException(404, "Summary not found.")
    course = academic.material_course(db, s["material_id"])
    content = json.loads(s["content"])
    return {
        "id": str(s["summary_id"]),
        "style": s["summary_type"],
        "material": {"id": str(s["material_id"]), "title": s["title"], "course_title": course["course_name"] if course else ""},
        **content,
    }


# ----------------------------------------------------------------- quizzes


class QuizIn(BaseModel):
    course_id: str | None = None
    material_id: str | None = None
    topic_id: str | None = None
    count: int = Field(ge=3, le=20)
    difficulty: str = Field(pattern="^(easy|challenging)$")
    question_type: str = Field(pattern="^(mcq|true_false)$")

    @field_validator("difficulty", mode="before")
    @classmethod
    def normalize_difficulty(cls, value):
        if isinstance(value, str):
            value = value.strip().lower()
            # Preserve the existing stored difficulty and adaptive question mix.
            return "challenging" if value in {"difficult", "hard", "medium", "mixed"} else value
        return value


def _generate_questions(context_chunks: list[dict], count: int, difficulty: str, qtype: str) -> list[dict]:
    """Ask the model in batches of 5 (small models are more reliable that way)."""
    questions, seen = [], set()
    batch_no = 0
    while len(questions) < count and batch_no < (count // 5) + 4:
        n = min(5, count - len(questions))
        # Rotate through the material so batches cover different parts.
        start = (batch_no * len(context_chunks) // max(1, (count // 5) + 1)) % max(1, len(context_chunks))
        context = llm.build_context(context_chunks[start:] + context_chunks[:start], 6000)
        fmt = (
            '"options": ["True", "False"], "answer_index": 0 or 1'
            if qtype == "true_false"
            else '"options": [4 short answer choices], "answer_index": index (0-3) of the correct choice'
        )
        mix = "mostly easy recall with a few medium" if difficulty == "easy" else "mostly medium and hard application questions"
        data = llm.chat_json(
            GROUNDED,
            f"""Create {n} {'true/false statements' if qtype == 'true_false' else 'multiple-choice questions'} from the material below.
Difficulty: {mix}. Each question must be answerable from the material. Do not repeat these questions: {list(seen)[:10]}
Return JSON: {{"questions": [{{"question": "...", {fmt}, "topic": "2-4 word topic name", "difficulty": "easy|medium|hard"}}]}}

COURSE MATERIAL:
{context}""",
            temperature=0.5,
        )
        batch_no += 1
        for q in (data.get("questions") if isinstance(data, dict) else data) or []:
            if not isinstance(q, dict):
                continue
            text = str(q.get("question") or "").strip()
            options = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()]
            if qtype == "true_false":
                options = ["True", "False"]
            try:
                answer = int(q.get("answer_index"))
            except (TypeError, ValueError):
                continue
            if not text or text.lower() in seen or len(options) < 2 or not (0 <= answer < len(options)):
                continue
            seen.add(text.lower())
            questions.append({
                "text": text[:1000],
                "options": options[:5],
                "answer": answer,
                "topic": str(q.get("topic") or "General").strip()[:120],
                "difficulty": q.get("difficulty") if q.get("difficulty") in ("easy", "medium", "hard") else "medium",
            })
            if len(questions) >= count:
                break
    return questions


@router.post("/quizzes")
def create_quiz(body: QuizIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    topic_id = int(body.topic_id) if body.topic_id and body.topic_id.isdigit() else None
    if body.material_id:
        m = _student_material(db, user, int(body.material_id))
        material_ids, material = [m["material_id"]], m
        course = academic.material_course(db, m["material_id"])
    elif topic_id:
        t = db.one("SELECT course_id FROM topics WHERE topic_id = ?", topic_id)
        if not t:
            raise HTTPException(404, "Topic not found.")
        material_ids = academic.visible_material_ids(db, user.id, t["course_id"])
        material, course = None, db.one("SELECT course_id, course_code, course_name FROM courses WHERE course_id = ?", t["course_id"])
    else:
        raise HTTPException(422, "Choose a material or topic.")

    chunks = _chunks(db, material_ids, topic_id) or _chunks(db, material_ids)
    if not chunks:
        raise HTTPException(422, "There is no indexed material to build a quiz from yet.")
    questions = _generate_questions(chunks, body.count, body.difficulty, body.question_type)
    if not questions:
        raise HTTPException(502, "The AI couldn't create questions from this material. Please try again.")

    # Link question topics to course topics where names match.
    course_topics = db.all("SELECT topic_id, topic_name FROM topics WHERE course_id = ?", course["course_id"]) if course else []

    def topic_for(name: str) -> int | None:
        n = name.lower()
        for t in course_topics:
            tn = t["topic_name"].lower()
            if n in tn or tn in n:
                return t["topic_id"]
        return topic_id or (material["topic_id"] if material else None)

    title = f"{_short_title(material['title']) if material else 'Revision'} Quiz"
    quiz_id = db.insert(
        "INSERT INTO quizzes (course_code, title, total_questions, difficulty_level, quiz_type, created_by, material_id, "
        "course_id, topic_id, time_limit_seconds) OUTPUT INSERTED.quiz_id VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        course["course_code"] if course else "N/A", title[:200], len(questions), body.difficulty, body.question_type,
        user.id, material["material_id"] if material else None, course["course_id"] if course else None, topic_id,
        len(questions) * SECONDS_PER_QUESTION,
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


def _attempt(db: Db, user_id: int, quiz_id: int, *, lock: bool = False) -> dict:
    lock_hint = " WITH (UPDLOCK, HOLDLOCK)" if lock else ""
    a = db.one(
        f"SELECT TOP 1 qa.*, q.title, q.total_questions, q.time_limit_seconds, q.course_id, q.difficulty_level, q.quiz_type, DATEDIFF(second, qa.started_at, SYSDATETIME()) AS elapsed_seconds FROM quiz_attempts qa{lock_hint} "
        "JOIN quizzes q ON q.quiz_id = qa.quiz_id WHERE qa.quiz_id = ? AND qa.student_id = ? ORDER BY qa.attempt_id DESC",
        quiz_id, user_id,
    )
    if not a:
        raise HTTPException(404, "This quiz could not be found.")
    return a


@router.get("/quizzes/{quiz_id}")
def quiz_session(quiz_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = _attempt(db, user.id, quiz_id)
    answered = db.scalar("SELECT COUNT(*) FROM quiz_answers WHERE attempt_id = ?", a["attempt_id"])
    return {
        "id": str(quiz_id), "title": a["title"], "total": a["total_questions"],
        "time_limit_seconds": a["time_limit_seconds"] or a["total_questions"] * SECONDS_PER_QUESTION,
        "started_at": a["started_at"], "elapsed_seconds": max(0, a["elapsed_seconds"] or 0),
        "difficulty_label": a["difficulty_label"] or "Medium", "answered": answered,
        "finished": a["finished_at"] is not None,
        "attempt_id": a["attempt_id"], "difficulty_level": a["difficulty_level"], "quiz_type": a["quiz_type"],
    }


@router.get("/quizzes/{quiz_id}/next")
def next_question(quiz_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = _attempt(db, user.id, quiz_id)
    if a["finished_at"]:
        return {"done": True}
    remaining = db.all(
        "SELECT question_id, question_text, position, topic_label, difficulty FROM quiz_questions WHERE quiz_id = ? "
        "AND question_id NOT IN (SELECT question_id FROM quiz_answers WHERE attempt_id = ?) ORDER BY position",
        quiz_id, a["attempt_id"],
    )
    if not remaining:
        return {"done": True}
    target = {"Easy": "easy", "Medium": "medium", "Hard": "hard"}.get(a["difficulty_label"] or "Medium", "medium")
    q = next((r for r in remaining if r["difficulty"] == target), remaining[0])
    answered = db.scalar("SELECT COUNT(*) FROM quiz_answers WHERE attempt_id = ?", a["attempt_id"])
    options = db.all("SELECT option_id, option_text FROM quiz_options WHERE question_id = ? ORDER BY option_id", q["question_id"])
    return {
        "id": str(q["question_id"]), "index": answered, "topic": q["topic_label"] or "General", "text": q["question_text"],
        "options": [{"id": str(o["option_id"]), "label": o["option_text"]} for o in options],
    }


class AnswerIn(BaseModel):
    question_id: int = Field(gt=0)
    option_id: int = Field(gt=0)


@router.post("/quizzes/{quiz_id}/answers")
def answer(quiz_id: int, body: AnswerIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = _attempt(db, user.id, quiz_id, lock=True)
    if a["finished_at"]:
        raise HTTPException(409, "This quiz is already finished.")
    opt = db.one(
        "SELECT o.option_id, o.is_correct FROM quiz_options o JOIN quiz_questions q ON q.question_id = o.question_id "
        "WHERE o.option_id = ? AND q.question_id = ? AND q.quiz_id = ?",
        int(body.option_id), int(body.question_id), quiz_id,
    )
    if not opt:
        raise HTTPException(422, "That answer doesn't belong to this question.")
    saved = db.one("SELECT selected_option_id FROM quiz_answers WHERE attempt_id = ? AND question_id = ?",
                   a["attempt_id"], body.question_id)
    if saved:
        if saved["selected_option_id"] == body.option_id:
            return {"difficulty_label": a["difficulty_label"]}
        raise HTTPException(409, "This question was already answered.")
    db.execute(
        "INSERT INTO quiz_answers (attempt_id, question_id, selected_option_id, is_correct) VALUES (?, ?, ?, ?)",
        a["attempt_id"], int(body.question_id), opt["option_id"], 1 if opt["is_correct"] else 0,
    )
    last = [r["is_correct"] for r in db.all(
        "SELECT TOP 2 is_correct FROM quiz_answers WHERE attempt_id = ? ORDER BY answer_id DESC", a["attempt_id"]
    )]
    label = "Hard" if len(last) == 2 and all(last) else "Easy" if last and not last[0] else "Medium"
    db.execute("UPDATE quiz_attempts SET difficulty_label = ? WHERE attempt_id = ?", label, a["attempt_id"])
    return {"difficulty_label": label}


class FinishIn(BaseModel):
    time_taken_seconds: int = Field(ge=0)


@router.post("/quizzes/{quiz_id}/finish")
def finish(quiz_id: int, body: FinishIn | None = None, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    a = _attempt(db, user.id, quiz_id, lock=True)
    if a["finished_at"]:
        return _result(db, a)
    correct = db.scalar("SELECT COUNT(*) FROM quiz_answers WHERE attempt_id = ? AND is_correct = 1", a["attempt_id"])
    seconds = max(1, a["elapsed_seconds"] or 0)
    if body is not None:
        seconds = min(seconds, max(1, body.time_taken_seconds))
    db.execute(
        "UPDATE quiz_attempts SET total_score = ?, finished_at = SYSDATETIME(), time_taken_seconds = ? WHERE attempt_id = ?",
        correct, seconds, a["attempt_id"],
    )
    db.execute(
        "INSERT INTO study_activity (user_id, course_id, activity, seconds) VALUES (?, ?, 'quiz', ?)",
        user.id, a["course_id"], min(seconds, 4 * 3600),
    )

    # Per-topic progress + revision suggestions for weak topics.
    per_topic = db.all(
        """
        SELECT q.topic_id, MAX(t.topic_name) AS topic_name, COUNT(*) AS asked,
               SUM(CASE WHEN ans.is_correct = 1 THEN 1 ELSE 0 END) AS correct
        FROM quiz_questions q
        JOIN topics t ON t.topic_id = q.topic_id
        LEFT JOIN quiz_answers ans ON ans.question_id = q.question_id AND ans.attempt_id = ?
        WHERE q.quiz_id = ? AND q.topic_id IS NOT NULL
        GROUP BY q.topic_id
        """,
        a["attempt_id"], quiz_id,
    )
    for t in per_topic:
        pct = round(100 * (t["correct"] or 0) / t["asked"])
        existing = db.one(
            "SELECT progress_id, quiz_average FROM student_progress WHERE student_id = ? AND course_id = ? AND topic_id = ?",
            user.id, a["course_id"], t["topic_id"],
        )
        avg = round((float(existing["quiz_average"]) + pct) / 2) if existing else pct
        weak, strong = avg < 60, avg >= 85
        if existing:
            db.execute(
                "UPDATE student_progress SET quiz_average = ?, is_weak_point = ?, is_strong_point = ?, last_revised_at = SYSDATETIME() "
                "WHERE progress_id = ?",
                avg, weak, strong, existing["progress_id"],
            )
        elif a["course_id"]:
            db.execute(
                "INSERT INTO student_progress (student_id, course_id, topic_id, quiz_average, is_weak_point, is_strong_point) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                user.id, a["course_id"], t["topic_id"], avg, weak, strong,
            )
        if weak:
            notify(db, user.id, title=f"Revise {t['topic_name']}", message=f"Your last quiz score on {t['topic_name']} was {pct}%.",
                   audience="suggestion", kind="revise", action_type="revise_topic", action_label="Revise", target_id=t["topic_id"])
    return _result(db, {**a, "total_score": correct, "time_taken_seconds": seconds, "finished_at": True})


@router.get("/quizzes/{quiz_id}/result")
def result(quiz_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    return _result(db, _attempt(db, user.id, quiz_id))


def _result(db: Db, a: dict) -> dict:
    if not a["finished_at"]:
        raise HTTPException(409, "Finish the quiz to see the results.")
    quiz_id = a["quiz_id"]
    rows = db.all(
        "SELECT q.topic_label, q.topic_id, COUNT(*) AS asked, SUM(CASE WHEN ans.is_correct = 1 THEN 1 ELSE 0 END) AS correct "
        "FROM quiz_questions q LEFT JOIN quiz_answers ans ON ans.question_id = q.question_id AND ans.attempt_id = ? "
        "WHERE q.quiz_id = ? GROUP BY q.topic_label, q.topic_id",
        a["attempt_id"], quiz_id,
    )
    def short_label(name: str) -> str:
        # "AI Heuristics" -> "Heuristi", "Chain rule" -> "Chain": skip acronym prefixes shared by many topics.
        words = name.split()
        word = words[1] if len(words) > 1 and words[0].isupper() else words[0]
        return word[:8]

    topics = []
    for r in rows:
        name = r["topic_label"] or "General"
        topics.append({
            "id": f"{r['topic_id'] or 0}-{name}", "name": name, "short_label": short_label(name),
            "accuracy_percent": round(100 * (r["correct"] or 0) / r["asked"]),
            "topic_id": r["topic_id"],
        })
    ranked = sorted(topics, key=lambda t: t["accuracy_percent"], reverse=True)
    weakest = ranked[-1] if ranked else None
    correct = int(a["total_score"] or 0)
    total = a["total_questions"]
    questions = _question_results(db, a["attempt_id"], quiz_id)
    return {
        "attempt_id": a["attempt_id"], "quiz_id": quiz_id,
        "score": correct, "total_questions": total,
        "accuracy_percent": round(100 * correct / total) if total else 0,
        "time_taken_seconds": a["time_taken_seconds"] or 0,
        "question_results": questions,
        "questions": questions,
        "id": str(quiz_id),
        "title": re.sub(r"\s+Quiz$", "", a["title"]),
        "total": a["total_questions"],
        "correct": correct,
        "time_seconds": a["time_taken_seconds"] or 0,
        "topics": [{k: v for k, v in t.items() if k != "topic_id"} for t in topics],
        "strong": [t["name"] for t in ranked if t["accuracy_percent"] >= 75][:2],
        "needs_revision": [t["name"] for t in ranked if t["accuracy_percent"] < 75][-2:],
        "recommendation": {"text": f"Revise {weakest['name'].lower()}, then try 5 focused questions.", "topic_id": str(weakest["topic_id"])}
        if weakest and weakest["accuracy_percent"] < 75 and weakest["topic_id"] else None,
    }


@router.get("/quizzes/{quiz_id}/review")
def review(quiz_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    return _result(db, _attempt(db, user.id, quiz_id))


@router.get("/quiz-attempts/{attempt_id}")
def saved_attempt(attempt_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    attempt = db.one(
        """SELECT qa.*, q.title, q.total_questions FROM quiz_attempts qa
           JOIN quizzes q ON q.quiz_id = qa.quiz_id
           WHERE qa.attempt_id = ? AND qa.student_id = ?""",
        attempt_id, user.id,
    )
    if not attempt:
        raise HTTPException(404, "Attempt not found.")
    return _result(db, attempt)


def _question_results(db: Db, attempt_id: int, quiz_id: int) -> list[dict]:
    rows = db.all(
        """SELECT q.question_id, q.question_text, q.topic_label, a.selected_option_id, a.is_correct,
                  o.option_id, o.option_text, o.is_correct AS option_correct
           FROM quiz_questions q
           LEFT JOIN quiz_answers a ON a.question_id = q.question_id AND a.attempt_id = ?
           LEFT JOIN quiz_options o ON o.question_id = q.question_id
           WHERE q.quiz_id = ? ORDER BY q.position, q.question_id, o.option_id""",
        attempt_id, quiz_id,
    )
    questions = {}
    for row in rows:
        question_id = row["question_id"]
        selected = row["selected_option_id"]
        question = questions.setdefault(question_id, {
            "question_id": question_id, "question_text": row["question_text"],
            "id": str(question_id), "text": row["question_text"], "topic": row["topic_label"],
            "selected_option_id": selected, "is_correct": bool(row["is_correct"]),
            "selected_option_text": None, "correct_option_text": None, "options": [],
        })
        if row["option_id"] is None:
            continue
        correct = bool(row["option_correct"])
        question["options"].append({
            "id": str(row["option_id"]), "label": row["option_text"], "correct": correct,
        })
        if correct:
            question["correct_option_text"] = row["option_text"]
        if row["option_id"] == selected:
            question["selected_option_text"] = row["option_text"]
    return list(questions.values())


# ----------------------------------------------------------------- flashcards


class FlashcardsIn(BaseModel):
    material_id: str
    categories: list[str] = Field(min_length=1)
    count: int = Field(ge=5, le=30)


CATEGORY_HINTS = {
    "concepts": "core concepts and definitions",
    "formulas": "formulas and notation",
    "examples": "important worked examples",
    "exam": "exam-focused facts",
    "diagrams": "processes and diagram descriptions",
}


@router.post("/flashcards")
def create_flashcards(body: FlashcardsIn, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    m = _student_material(db, user, int(body.material_id))
    course = academic.material_course(db, m["material_id"])
    if not course or not course["course_id"]:
        raise HTTPException(422, "This material isn't linked to a course.")
    categories = [c for c in body.categories if c in CATEGORY_HINTS] or ["concepts"]
    chunks = _chunks(db, [m["material_id"]])
    cards, seen, batch = [], set(), 0
    while len(cards) < body.count and batch < (body.count // 8) + 3:
        n = min(8, body.count - len(cards))
        start = (batch * len(chunks) // max(1, body.count // 8 + 1)) % max(1, len(chunks))
        data = llm.chat_json(
            GROUNDED,
            f"""Create {n} study flashcards from the material below, covering: {', '.join(CATEGORY_HINTS[c] for c in categories)}.
Avoid these fronts: {list(seen)[:10]}
Return JSON: {{"cards": [{{"front": "question", "back": "short answer", "explanation": "one sentence", "category": one of {categories}, "page": page number from [p.N] tags or null}}]}}

COURSE MATERIAL:
{llm.build_context(chunks[start:] + chunks[:start], 6000)}""",
            temperature=0.5,
        )
        batch += 1
        for c in (data.get("cards") if isinstance(data, dict) else data) or []:
            if not isinstance(c, dict):
                continue
            front, back = str(c.get("front") or "").strip(), str(c.get("back") or "").strip()
            if not front or not back or front.lower() in seen:
                continue
            seen.add(front.lower())
            try:
                page = int(c.get("page")) if c.get("page") is not None else None
            except (TypeError, ValueError):
                page = None
            cards.append({"front": front[:500], "back": back[:500], "explanation": str(c.get("explanation") or "")[:500],
                          "category": c.get("category") if c.get("category") in categories else categories[0], "page": page})
            if len(cards) >= body.count:
                break
    if not cards:
        raise HTTPException(502, "The AI couldn't create flashcards from this material. Please try again.")

    deck_id = db.insert(
        "INSERT INTO flashcard_decks (user_id, material_id, title, categories) OUTPUT INSERTED.deck_id VALUES (?, ?, ?, ?)",
        user.id, m["material_id"], m["title"][:200], ",".join(categories),
    )
    for pos, c in enumerate(cards):
        db.execute(
            "INSERT INTO flashcards (course_id, topic_id, text_statement, answer, deck_id, category, explanation, page_number, position) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            course["course_id"], m["topic_id"], c["front"], c["back"], deck_id, c["category"], c["explanation"], c["page"], pos,
        )
    return {"id": str(deck_id)}


@router.get("/flashcards/{deck_id}")
def get_deck(deck_id: int, user: CurrentUser = Depends(require_student), db: Db = Depends(get_db)):
    d = db.one("SELECT deck_id, title, material_id FROM flashcard_decks WHERE deck_id = ? AND user_id = ?", deck_id, user.id)
    if not d:
        raise HTTPException(404, "Deck not found.")
    cards = db.all(
        "SELECT flashcard_id, text_statement, answer, explanation, page_number FROM flashcards WHERE deck_id = ? ORDER BY position",
        deck_id,
    )
    label = _short_title(d["title"]).split(" ")[0] if d["title"].lower().startswith("lecture") else d["title"][:30]
    lecture = re.match(r"^(Lecture\s*\d+)", d["title"], re.I)
    label = lecture.group(1) if lecture else label
    return {
        "id": str(deck_id),
        "material_title": d["title"],
        "cards": [
            {
                "id": str(c["flashcard_id"]), "front": c["text_statement"], "back": c["answer"], "explanation": c["explanation"] or "",
                "source": {"label": f"{label} · p. {c['page_number']}", "material_id": str(d["material_id"]), "page": c["page_number"]}
                if c["page_number"] else None,
            }
            for c in cards
        ],
    }
