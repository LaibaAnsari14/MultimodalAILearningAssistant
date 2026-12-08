"""Weekly progress analytics for the student Progress screen."""

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, Query

from ..db import Db, get_db
from ..security import CurrentUser, require_student
from ..services import academic
from .student import LEARNING_ACTIVITY_PARAMS, LEARNING_ACTIVITY_SQL, quiz_average, streak_days

router = APIRouter(tags=["progress"])
DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"]


@router.get("/students/me/progress")
def progress(
    week_start: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    today = date.today()
    start = date.fromisoformat(week_start) if week_start else today - timedelta(days=today.weekday())
    start = start - timedelta(days=start.weekday())  # always a Monday
    end = start + timedelta(days=6)
    start_dt, end_dt = datetime.combine(start, datetime.min.time()), datetime.combine(end + timedelta(days=1), datetime.min.time())

    study = {r["d"][:10]: r["s"] for r in db.all(
        "SELECT CAST(created_at AS DATE) AS d, SUM(seconds) AS s FROM study_activity WHERE user_id = ? AND created_at >= ? AND created_at < ? "
        "GROUP BY CAST(created_at AS DATE)", user.id, start_dt, end_dt)}
    quiz = {r["d"][:10]: r["p"] for r in db.all(
        "SELECT CAST(qa.finished_at AS DATE) AS d, AVG(CAST(qa.total_score AS FLOAT) / NULLIF(q.total_questions, 0)) * 100 AS p "
        "FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id WHERE qa.student_id = ? AND qa.finished_at >= ? AND qa.finished_at < ? "
        "GROUP BY CAST(qa.finished_at AS DATE)", user.id, start_dt, end_dt)}
    prev_seconds = db.scalar(
        "SELECT COALESCE(SUM(seconds), 0) FROM study_activity WHERE user_id = ? AND created_at >= ? AND created_at < ?",
        user.id, start_dt - timedelta(days=7), start_dt,
    ) or 0

    days = [start + timedelta(days=i) for i in range(7)]
    study_by_day = [{"day": DAY_LABELS[i], "minutes": round((study.get(d.isoformat()) or 0) / 60)} for i, d in enumerate(days)]
    quiz_by_day = [{"day": DAY_LABELS[i], "percent": round(quiz.get(d.isoformat()) or 0)} for i, d in enumerate(days)]
    week_seconds = sum(study.values()) if study else 0
    change = round(100 * (week_seconds - prev_seconds) / prev_seconds) if prev_seconds else (100 if week_seconds else 0)

    allocations = academic.student_allocations(db, user.id)
    subjects = []
    for a in allocations:
        avg = quiz_average(db, user.id, a["course_id"])
        coverage = academic.coverage_percent(db, a["course_id"], a["session_id"], a["allocation_id"])
        subjects.append({"id": str(a["course_id"]), "name": a["course_name"], "percent": avg if avg is not None else coverage})
    overall = round(sum(s["percent"] for s in subjects) / len(subjects)) if subjects else 0

    # Topics practised this week: topics of questions in quizzes the student finished this week.
    topics = db.all(
        """
        SELECT sp.topic_id, t.topic_name, sp.quiz_average, sp.is_weak_point, sp.is_strong_point, sp.last_revised_at,
               (SELECT COUNT(DISTINCT qa.attempt_id) FROM quiz_answers qa JOIN quiz_questions qq ON qq.question_id = qa.question_id
                JOIN quiz_attempts at ON at.attempt_id = qa.attempt_id
                WHERE qq.topic_id = sp.topic_id AND at.student_id = sp.student_id) AS revisions
        FROM student_progress sp JOIN topics t ON t.topic_id = sp.topic_id
        WHERE sp.student_id = ?
          AND EXISTS (SELECT 1 FROM quiz_attempts at JOIN quiz_questions qq ON qq.quiz_id = at.quiz_id
                      WHERE at.student_id = sp.student_id AND qq.topic_id = sp.topic_id
                        AND at.finished_at >= ? AND at.finished_at < ?)
        ORDER BY sp.is_weak_point DESC, sp.last_revised_at DESC
        """,
        user.id, start_dt, end_dt,
    )
    # Learning sessions this week: quizzes finished + summaries + flashcard decks generated.
    week_activity = db.all(
        f"SELECT kind, COUNT(*) AS n FROM ({LEARNING_ACTIVITY_SQL}) a WHERE a.at >= ? AND a.at < ? GROUP BY kind",
        *[user.id] * LEARNING_ACTIVITY_PARAMS, start_dt, end_dt,
    )
    activity_counts = {r["kind"]: r["n"] for r in week_activity}
    sessions_count = sum(activity_counts.values())
    semester = db.scalar("SELECT semester_no FROM students WHERE student_id = ?", user.id)
    return {
        "week": {"start": start.isoformat(), "end": end.isoformat()},
        "semester": semester,
        "overall_percent": overall,
        "quiz_average_percent": quiz_average(db, user.id) or 0,
        "study_minutes": round(week_seconds / 60),
        "streak_days": streak_days(db, user.id),
        "study_by_day": study_by_day,
        "study_change_percent": change,
        "quiz_by_day": quiz_by_day,
        "subjects": subjects,
        "sessions_count": sessions_count,
        "sessions_breakdown": {k: activity_counts.get(k, 0) for k in ("quiz", "summary", "flashcards")},
        "topics": [
            {
                "id": str(t["topic_id"]),
                "name": t["topic_name"],
                "status": "needs_revision" if t["is_weak_point"] else "mastered" if t["is_strong_point"] else "in_progress",
                "quiz_percent": round(t["quiz_average"] or 0),
                "last_reviewed_at": t["last_revised_at"],
                "revisions": t["revisions"] or 0,
            }
            for t in topics[:10]
        ],
    }
