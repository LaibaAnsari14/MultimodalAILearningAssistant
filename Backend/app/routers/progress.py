"""Weekly progress analytics for the student Progress screen."""

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query

from ..db import Db, get_db
from ..security import CurrentUser, require_student
from ..services import academic
from .student import LEARNING_ACTIVITY_PARAMS, LEARNING_ACTIVITY_SQL, streak_days

router = APIRouter(tags=["progress"])
DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"]


@router.get("/students/me/progress")
def progress(
    week_start: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    user: CurrentUser = Depends(require_student),
    db: Db = Depends(get_db),
):
    today = date.today()
    try:
        start = date.fromisoformat(week_start) if week_start else today
    except ValueError as exc:
        raise HTTPException(422, "Choose a valid week start date.") from exc
    start = start - timedelta(days=start.weekday())  # always a Monday
    end = start + timedelta(days=6)
    start_dt, end_dt = datetime.combine(start, datetime.min.time()), datetime.combine(end + timedelta(days=1), datetime.min.time())

    study = {r["d"][:10]: r["s"] for r in db.all(
        "SELECT CAST(created_at AS DATE) AS d, SUM(seconds) AS s FROM study_activity WHERE user_id = ? AND activity = 'study' AND created_at >= ? AND created_at < ? "
        "GROUP BY CAST(created_at AS DATE)", user.id, start_dt, end_dt)}
    quiz = {r["d"][:10]: r["p"] for r in db.all(
        "SELECT CAST(qa.finished_at AS DATE) AS d, AVG(CAST(qa.total_score AS FLOAT) / NULLIF(q.total_questions, 0)) * 100 AS p "
        "FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id WHERE qa.student_id = ? AND qa.finished_at >= ? AND qa.finished_at < ? "
        "GROUP BY CAST(qa.finished_at AS DATE)", user.id, start_dt, end_dt)}
    prev_seconds = db.scalar(
        "SELECT COALESCE(SUM(seconds), 0) FROM study_activity WHERE user_id = ? AND activity = 'study' AND created_at >= ? AND created_at < ?",
        user.id, start_dt - timedelta(days=7), start_dt,
    ) or 0

    days = [start + timedelta(days=i) for i in range(7)]
    study_by_day = [{"day": DAY_LABELS[i], "minutes": round((study.get(d.isoformat()) or 0) / 60)} for i, d in enumerate(days)]
    quiz_by_day = [{"day": DAY_LABELS[i], "percent": round(quiz.get(d.isoformat()) or 0)} for i, d in enumerate(days)]
    week_seconds = sum(study.values()) if study else 0
    change = round(100 * (week_seconds - prev_seconds) / prev_seconds) if prev_seconds else None

    today_seconds = db.scalar(
        "SELECT COALESCE(SUM(seconds), 0) FROM study_activity "
        "WHERE user_id = ? AND activity = 'study' AND created_at >= ? AND created_at < ?",
        user.id, today, today + timedelta(days=1),
    )
    quiz_averages = db.all(
        "SELECT q.course_id, GROUPING(q.course_id) AS overall, AVG(100.0 * qa.total_score / NULLIF(q.total_questions, 0)) AS [percent] "
        "FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id "
        "WHERE qa.student_id = ? AND qa.finished_at >= ? AND qa.finished_at < ? "
        "GROUP BY GROUPING SETS ((q.course_id), ())",
        user.id, start_dt, end_dt,
    )
    allocations = academic.student_allocations(db, user.id)
    by_course = {r["course_id"]: round(r["percent"]) for r in quiz_averages
                 if not r["overall"] and r["percent"] is not None}
    average = next((round(r["percent"]) for r in quiz_averages
                    if r["overall"] and r["percent"] is not None), None)
    subjects = []
    for a in allocations:
        avg = by_course.get(a["course_id"])
        coverage = academic.coverage_percent(db, a["course_id"], a["session_id"], a["allocation_id"])
        topic_count = db.scalar(
            "SELECT COUNT(*) FROM topics WHERE course_id = ? AND session_id = ? AND week_no > 0",
            a["course_id"], a["session_id"],
        )
        subjects.append({
            "id": str(a["course_id"]), "name": a["course_name"], "percent": avg if avg is not None else coverage,
            "topic_count": topic_count, "percent_basis": "quiz_average" if avg is not None else "coverage",
        })
    overall = round(sum(s["percent"] for s in subjects) / len(subjects)) if subjects else 0

    # Reconstruct weekly topic performance from graded questions. The cumulative
    # student_progress row changes on later attempts and cannot represent an older week.
    topics = db.all(
        """
        WITH per_attempt AS (
            SELECT qq.topic_id, qa.attempt_id, qa.finished_at, COUNT(*) AS asked,
                   SUM(CASE WHEN ans.is_correct = 1 THEN 1 ELSE 0 END) AS correct
            FROM quiz_attempts qa
            JOIN quiz_questions qq ON qq.quiz_id = qa.quiz_id
            LEFT JOIN quiz_answers ans ON ans.attempt_id = qa.attempt_id AND ans.question_id = qq.question_id
            WHERE qa.student_id = ? AND qa.finished_at >= ? AND qa.finished_at < ?
              AND qq.topic_id IS NOT NULL
            GROUP BY qq.topic_id, qa.attempt_id, qa.finished_at
        ), ranked AS (
            SELECT *, ROW_NUMBER() OVER (PARTITION BY topic_id ORDER BY finished_at DESC, attempt_id DESC) AS latest
            FROM per_attempt
        )
        SELECT r.topic_id, t.topic_name, COUNT(*) AS revisions, MAX(r.finished_at) AS last_reviewed_at,
               MAX(CASE WHEN r.latest = 1 THEN r.attempt_id END) AS attempt_id,
               CAST(ROUND(100.0 * SUM(r.correct) / SUM(r.asked), 0) AS INT) AS quiz_percent
        FROM ranked r JOIN topics t ON t.topic_id = r.topic_id
        GROUP BY r.topic_id, t.topic_name
        ORDER BY quiz_percent, last_reviewed_at DESC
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
    attempts = db.all(
        """
        SELECT qa.attempt_id, qa.quiz_id, q.title, qa.total_score AS score,
               q.total_questions AS total, qa.finished_at AS [date],
               CAST(ROUND(100.0 * qa.total_score / NULLIF(q.total_questions, 0), 0) AS INT) AS score_percent
        FROM quiz_attempts qa JOIN quizzes q ON q.quiz_id = qa.quiz_id
        WHERE qa.student_id = ? AND qa.finished_at >= ? AND qa.finished_at < ?
        ORDER BY qa.finished_at DESC, qa.attempt_id DESC
        """, user.id, start_dt, end_dt,
    )
    semester = db.scalar("SELECT semester_no FROM students WHERE student_id = ?", user.id)
    active_session = academic.active_session(db)
    return {
        "session_start": active_session["start_date"] if active_session else None,
        "week": {"start": start.isoformat(), "end": end.isoformat()},
        "semester": semester,
        "overall_percent": overall,
        "quiz_average_percent": average,
        "quiz_average": average,
        "quiz_trend_bars": quiz_by_day,
        "quiz_attempts": attempts,
        "today_study_seconds": today_seconds,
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
                "status": "needs_revision" if t["quiz_percent"] < 60 else "mastered" if t["quiz_percent"] >= 85 else "in_progress",
                "quiz_percent": t["quiz_percent"],
                "last_reviewed_at": t["last_reviewed_at"],
                "revisions": t["revisions"],
                "attempt_id": t["attempt_id"],
            }
            for t in topics
        ],
    }
