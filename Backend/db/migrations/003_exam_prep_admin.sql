/* ============================================================================
   CurioCortex — Migration 003: exam preparation, bilingual tutor, admin account
   ----------------------------------------------------------------------------
   * ADDITIVE ONLY and IDEMPOTENT (safe to run more than once).
   * The backend applies the same changes automatically when it starts
     (app/services/schema.py), so running this by hand is optional.

   What it adds
     exam_summaries   AI summaries of the topics every teacher of a course has
                      taught, for mid-term or final exam preparation
     quizzes          exam_type ('mids' / 'finals') for exam-preparation quizzes
     chat_history     question_language ('english' / 'roman_urdu' / 'urdu') and
                      question_en (the English translation used for searching)
     DATA             a first admin account if none exists
                      email: admin@curiocortex.edu   password: Curio@123
   ============================================================================ */

USE CURIO_CORTEX_DB_DRAFT;
GO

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
);
GO

IF COL_LENGTH('quizzes', 'exam_type')               IS NULL ALTER TABLE quizzes ADD exam_type NVARCHAR(10) NULL;
IF COL_LENGTH('chat_history', 'question_language')  IS NULL ALTER TABLE chat_history ADD question_language NVARCHAR(12) NULL;
IF COL_LENGTH('chat_history', 'question_en')        IS NULL ALTER TABLE chat_history ADD question_en NVARCHAR(MAX) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_exam_summaries_user')
    CREATE INDEX idx_exam_summaries_user ON exam_summaries (user_id, course_id, exam_type, generated_at);
GO

/* First admin account (password Curio@123, bcrypt cost 12). */
IF NOT EXISTS (SELECT 1 FROM users WHERE role = 'admin')
BEGIN
    DECLARE @id TABLE (user_id INT);
    INSERT INTO users (email, password_hash, role, status)
    OUTPUT INSERTED.user_id INTO @id
    VALUES ('admin@curiocortex.edu', '$2b$12$1IWpATVJ3EI8WdtcCadfCeIP8ZY7yYfq6.rUWoaPERJtt55XEtAW2', 'admin', 'active');
    INSERT INTO admins (admin_id, aname, access_level) SELECT user_id, 'System Administrator', 'full' FROM @id;
END
GO

PRINT 'Migration 003_exam_prep_admin completed.';
GO
