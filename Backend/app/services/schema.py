"""
Applies the additive database changes the code depends on (migrations 002-006) when the backend starts, so a fresh checkout works without running SQL by
hand. Every step checks first, so it is safe on every start.
"""

import logging

from ..db import session

log = logging.getLogger("curio.schema")

# Shared development password Curio@123 (same hash as migration 001).
DEFAULT_PASSWORD_HASH = "$2b$12$1IWpATVJ3EI8WdtcCadfCeIP8ZY7yYfq6.rUWoaPERJtt55XEtAW2"
DEFAULT_ADMIN_EMAIL = "admin@curiocortex.edu"

STEPS = [
    # 002 — tutor conversations
    "IF COL_LENGTH('chat_history', 'thread_id') IS NULL ALTER TABLE chat_history ADD thread_id NVARCHAR(40) NULL",
    "IF COL_LENGTH('chat_history', 'topic_id') IS NULL ALTER TABLE chat_history ADD topic_id INT NULL",
    # 003 — exam preparation + bilingual tutor
    """
    IF OBJECT_ID('exam_summaries') IS NULL
    CREATE TABLE exam_summaries (
        exam_summary_id INT IDENTITY(1,1) PRIMARY KEY,
        user_id         INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        course_id       INT NOT NULL REFERENCES courses(course_id),
        session_id      INT NOT NULL REFERENCES sessions(session_id),
        exam_type       NVARCHAR(10) NOT NULL CHECK (exam_type IN ('mids', 'finals')),
        topic_ids       NVARCHAR(MAX) NULL,
        content         NVARCHAR(MAX) NOT NULL,
        generated_at    DATETIME2 NOT NULL DEFAULT SYSDATETIME()
    )
    """,
    "IF COL_LENGTH('quizzes', 'exam_type') IS NULL ALTER TABLE quizzes ADD exam_type NVARCHAR(10) NULL",
    "IF COL_LENGTH('chat_history', 'question_language') IS NULL ALTER TABLE chat_history ADD question_language NVARCHAR(12) NULL",
    "IF COL_LENGTH('chat_history', 'question_en') IS NULL ALTER TABLE chat_history ADD question_en NVARCHAR(MAX) NULL",
    # 004 — exam weeks chosen by the course's teachers
    """
    IF OBJECT_ID('exam_settings') IS NULL
    CREATE TABLE exam_settings (
        course_id   INT NOT NULL REFERENCES courses(course_id),
        session_id  INT NOT NULL REFERENCES sessions(session_id),
        exam_type   NVARCHAR(10) NOT NULL CHECK (exam_type IN ('mids', 'finals')),
        from_week   INT NOT NULL,
        to_week     INT NOT NULL,
        updated_by  INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
        updated_at  DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT pk_exam_settings PRIMARY KEY (course_id, session_id, exam_type),
        CONSTRAINT ck_exam_settings_weeks CHECK (from_week >= 1 AND to_week >= from_week)
    )
    """,
    # 005 — topics teachers included in / excluded from an exam
    """
    IF OBJECT_ID('exam_topic_overrides') IS NULL
    CREATE TABLE exam_topic_overrides (
        course_id   INT NOT NULL REFERENCES courses(course_id),
        session_id  INT NOT NULL REFERENCES sessions(session_id),
        exam_type   NVARCHAR(10) NOT NULL CHECK (exam_type IN ('mids', 'finals')),
        topic_id    INT NOT NULL REFERENCES topics(topic_id) ON DELETE CASCADE,
        included    BIT NOT NULL,
        updated_by  INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
        updated_at  DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT pk_exam_topic_overrides PRIMARY KEY (course_id, session_id, exam_type, topic_id)
    )
    """,
    # 006 — semester calendar, upload weeks, tutor material selection
    "IF COL_LENGTH('sessions', 'teaching_end_date') IS NULL ALTER TABLE sessions ADD teaching_end_date DATE NULL",
    "IF COL_LENGTH('sessions', 'finals_start_date') IS NULL ALTER TABLE sessions ADD finals_start_date DATE NULL",
    "IF COL_LENGTH('sessions', 'finals_end_date') IS NULL ALTER TABLE sessions ADD finals_end_date DATE NULL",
    # Fall 2026: classes 31 Aug - 25 Dec (17 weeks), final exams 26 - 31 Dec.
    """
    UPDATE sessions SET teaching_end_date = '2026-12-25', finals_start_date = '2026-12-26', finals_end_date = '2026-12-31'
    WHERE start_date = '2026-08-31' AND teaching_end_date IS NULL
    """,
    "IF COL_LENGTH('materials', 'week_no') IS NULL ALTER TABLE materials ADD week_no INT NULL",
    # Teacher uploads already know their week through the linked week topic.
    """
    UPDATE m SET week_no = t.week_no FROM materials m JOIN topics t ON t.topic_id = m.topic_id
    WHERE m.week_no IS NULL AND t.week_no IS NOT NULL
    """,
    "IF COL_LENGTH('chat_history', 'selected_material_ids') IS NULL ALTER TABLE chat_history ADD selected_material_ids NVARCHAR(400) NULL",
]


def ensure_schema() -> None:
    """Run every step; log (don't crash) if the database user can't alter tables."""
    try:
        with session() as db:
            for sql in STEPS:
                db.execute(sql)
            if not db.scalar("SELECT COUNT(*) FROM users WHERE role = 'admin'"):
                admin_id = db.insert(
                    "INSERT INTO users (email, password_hash, role, status) OUTPUT INSERTED.user_id VALUES (?, ?, 'admin', 'active')",
                    DEFAULT_ADMIN_EMAIL, DEFAULT_PASSWORD_HASH,
                )
                db.execute("INSERT INTO admins (admin_id, aname, access_level) VALUES (?, 'System Administrator', 'full')", admin_id)
                log.warning("Created the first admin account: %s / Curio@123 — change the password after signing in.", DEFAULT_ADMIN_EMAIL)
    except Exception:  # noqa: BLE001
        log.exception("Could not apply schema updates automatically; run Backend/db/migrations/002-005 in SSMS.")
