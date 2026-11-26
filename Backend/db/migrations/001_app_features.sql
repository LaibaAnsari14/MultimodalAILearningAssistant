/* ============================================================================
   CurioCortex — Migration 001: app features
   ----------------------------------------------------------------------------
   * ADDITIVE ONLY: keeps every existing table, column and row.
   * IDEMPOTENT: safe to run more than once (every step checks first).
   * Copy-paste the whole file into SSMS and press Execute (F5).

   What it adds
     users            avatar_url, phone, bio, contact_email, last_login_at
     teachers         designation
     materials        offered_id (whole-course uploads), topic_id, original
                      filename, size/page/word counts, processing stage &
                      progress, vector doc id, review fields; wider file_type
     notifications    audience, kind, title, action target, context fields
     quizzes          created_by, material_id, course_id, time limit, source topic
     quiz_questions   position, topic label/id, difficulty
     quiz_attempts    started/finished timestamps, difficulty label
     flashcards       deck_id, category, explanation, page_number
     chat_history     course_id, attachment fields
     NEW TABLES       flashcard_decks, bookmarks, recent_searches, user_settings,
                      study_activity, password_resets, upload_trust
     DATA             shared password for every account (see the end)
   ============================================================================ */

USE CURIO_CORTEX_DB_DRAFT;
GO

/* ---------------------------------------------------------------------------
   1. users / teachers — profile fields
   --------------------------------------------------------------------------- */
IF COL_LENGTH('users', 'avatar_url')    IS NULL ALTER TABLE users ADD avatar_url NVARCHAR(500) NULL;
IF COL_LENGTH('users', 'phone')         IS NULL ALTER TABLE users ADD phone NVARCHAR(30) NULL;
IF COL_LENGTH('users', 'bio')           IS NULL ALTER TABLE users ADD bio NVARCHAR(240) NULL;
IF COL_LENGTH('users', 'contact_email') IS NULL ALTER TABLE users ADD contact_email NVARCHAR(150) NULL;
IF COL_LENGTH('users', 'last_login_at') IS NULL ALTER TABLE users ADD last_login_at DATETIME2 NULL;
IF COL_LENGTH('teachers', 'designation') IS NULL ALTER TABLE teachers ADD designation NVARCHAR(100) NULL;
GO

/* ---------------------------------------------------------------------------
   2. materials — more types, whole-course uploads, processing + review state
   --------------------------------------------------------------------------- */
IF COL_LENGTH('materials', 'offered_id')        IS NULL ALTER TABLE materials ADD offered_id INT NULL;
IF COL_LENGTH('materials', 'topic_id')          IS NULL ALTER TABLE materials ADD topic_id INT NULL;
IF COL_LENGTH('materials', 'original_filename') IS NULL ALTER TABLE materials ADD original_filename NVARCHAR(260) NULL;
IF COL_LENGTH('materials', 'file_size_bytes')   IS NULL ALTER TABLE materials ADD file_size_bytes BIGINT NULL;
IF COL_LENGTH('materials', 'file_count')        IS NULL ALTER TABLE materials ADD file_count INT NULL;
IF COL_LENGTH('materials', 'duration_seconds')  IS NULL ALTER TABLE materials ADD duration_seconds INT NULL;
IF COL_LENGTH('materials', 'word_count')        IS NULL ALTER TABLE materials ADD word_count INT NULL;
IF COL_LENGTH('materials', 'processing_stage')  IS NULL ALTER TABLE materials ADD processing_stage NVARCHAR(30) NULL;
IF COL_LENGTH('materials', 'progress_percent')  IS NULL ALTER TABLE materials ADD progress_percent INT NOT NULL CONSTRAINT DF_materials_progress DEFAULT 0;
IF COL_LENGTH('materials', 'vector_document_id') IS NULL ALTER TABLE materials ADD vector_document_id NVARCHAR(100) NULL;
IF COL_LENGTH('materials', 'reviewed_by')       IS NULL ALTER TABLE materials ADD reviewed_by INT NULL;
IF COL_LENGTH('materials', 'review_feedback')   IS NULL ALTER TABLE materials ADD review_feedback NVARCHAR(1000) NULL;
IF COL_LENGTH('materials', 'reviewed_at')       IS NULL ALTER TABLE materials ADD reviewed_at DATETIME2 NULL;
GO

IF OBJECT_ID('FK_materials_offered') IS NULL
    ALTER TABLE materials ADD CONSTRAINT FK_materials_offered FOREIGN KEY (offered_id) REFERENCES offered_courses(offered_id);
IF OBJECT_ID('FK_materials_topic') IS NULL
    ALTER TABLE materials ADD CONSTRAINT FK_materials_topic FOREIGN KEY (topic_id) REFERENCES topics(topic_id);
IF OBJECT_ID('FK_materials_reviewed_by') IS NULL
    ALTER TABLE materials ADD CONSTRAINT FK_materials_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(user_id);
GO

-- Replace the original file_type CHECK (pdf/audio/image/text) with a wider one.
DECLARE @ck SYSNAME = (
    SELECT TOP 1 cc.name FROM sys.check_constraints cc
    WHERE cc.parent_object_id = OBJECT_ID('materials')
      AND cc.definition LIKE '%file_type%'
      AND cc.name <> 'CK_materials_file_type_v2'
);
IF @ck IS NOT NULL EXEC('ALTER TABLE materials DROP CONSTRAINT [' + @ck + ']');
IF OBJECT_ID('CK_materials_file_type_v2') IS NULL
    ALTER TABLE materials ADD CONSTRAINT CK_materials_file_type_v2
        CHECK (file_type IN ('pdf', 'document', 'slides', 'audio', 'video', 'image', 'images', 'handwritten', 'text'));
GO

/* ---------------------------------------------------------------------------
   3. notifications — structured content
   --------------------------------------------------------------------------- */
IF COL_LENGTH('notifications', 'audience')     IS NULL ALTER TABLE notifications ADD audience NVARCHAR(20) NOT NULL CONSTRAINT DF_notifications_audience DEFAULT 'system';
IF COL_LENGTH('notifications', 'kind')         IS NULL ALTER TABLE notifications ADD kind NVARCHAR(30) NULL;
IF COL_LENGTH('notifications', 'title')        IS NULL ALTER TABLE notifications ADD title NVARCHAR(200) NULL;
IF COL_LENGTH('notifications', 'action_type')  IS NULL ALTER TABLE notifications ADD action_type NVARCHAR(30) NULL;
IF COL_LENGTH('notifications', 'action_label') IS NULL ALTER TABLE notifications ADD action_label NVARCHAR(60) NULL;
IF COL_LENGTH('notifications', 'target_id')    IS NULL ALTER TABLE notifications ADD target_id NVARCHAR(100) NULL;
IF COL_LENGTH('notifications', 'sender_id')    IS NULL ALTER TABLE notifications ADD sender_id INT NULL;
IF COL_LENGTH('notifications', 'allocation_id') IS NULL ALTER TABLE notifications ADD allocation_id INT NULL;
GO

/* ---------------------------------------------------------------------------
   4. quizzes — ownership, source, adaptive state
   --------------------------------------------------------------------------- */
IF COL_LENGTH('quizzes', 'created_by')         IS NULL ALTER TABLE quizzes ADD created_by INT NULL;
IF COL_LENGTH('quizzes', 'material_id')        IS NULL ALTER TABLE quizzes ADD material_id INT NULL;
IF COL_LENGTH('quizzes', 'course_id')          IS NULL ALTER TABLE quizzes ADD course_id INT NULL;
IF COL_LENGTH('quizzes', 'topic_id')           IS NULL ALTER TABLE quizzes ADD topic_id INT NULL;
IF COL_LENGTH('quizzes', 'time_limit_seconds') IS NULL ALTER TABLE quizzes ADD time_limit_seconds INT NULL;
IF COL_LENGTH('quiz_questions', 'position')    IS NULL ALTER TABLE quiz_questions ADD position INT NULL;
IF COL_LENGTH('quiz_questions', 'topic_label') IS NULL ALTER TABLE quiz_questions ADD topic_label NVARCHAR(120) NULL;
IF COL_LENGTH('quiz_questions', 'topic_id')    IS NULL ALTER TABLE quiz_questions ADD topic_id INT NULL;
IF COL_LENGTH('quiz_questions', 'difficulty')  IS NULL ALTER TABLE quiz_questions ADD difficulty NVARCHAR(10) NULL;
IF COL_LENGTH('quiz_attempts', 'started_at')   IS NULL ALTER TABLE quiz_attempts ADD started_at DATETIME2 NULL;
IF COL_LENGTH('quiz_attempts', 'finished_at')  IS NULL ALTER TABLE quiz_attempts ADD finished_at DATETIME2 NULL;
IF COL_LENGTH('quiz_attempts', 'difficulty_label') IS NULL ALTER TABLE quiz_attempts ADD difficulty_label NVARCHAR(10) NULL;
GO

IF OBJECT_ID('FK_quizzes_created_by') IS NULL
    ALTER TABLE quizzes ADD CONSTRAINT FK_quizzes_created_by FOREIGN KEY (created_by) REFERENCES users(user_id);
IF OBJECT_ID('FK_quizzes_material') IS NULL
    ALTER TABLE quizzes ADD CONSTRAINT FK_quizzes_material FOREIGN KEY (material_id) REFERENCES materials(material_id);
IF OBJECT_ID('FK_quizzes_course') IS NULL
    ALTER TABLE quizzes ADD CONSTRAINT FK_quizzes_course FOREIGN KEY (course_id) REFERENCES courses(course_id);
GO

/* ---------------------------------------------------------------------------
   5. flashcard decks
   --------------------------------------------------------------------------- */
IF OBJECT_ID('flashcard_decks') IS NULL
CREATE TABLE flashcard_decks (
    deck_id     INT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    material_id INT NULL REFERENCES materials(material_id),
    title       NVARCHAR(200) NOT NULL,
    categories  NVARCHAR(200) NULL,
    created_at  DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO
IF COL_LENGTH('flashcards', 'deck_id')     IS NULL ALTER TABLE flashcards ADD deck_id INT NULL;
IF COL_LENGTH('flashcards', 'category')    IS NULL ALTER TABLE flashcards ADD category NVARCHAR(30) NULL;
IF COL_LENGTH('flashcards', 'explanation') IS NULL ALTER TABLE flashcards ADD explanation NVARCHAR(MAX) NULL;
IF COL_LENGTH('flashcards', 'page_number') IS NULL ALTER TABLE flashcards ADD page_number INT NULL;
IF COL_LENGTH('flashcards', 'position')    IS NULL ALTER TABLE flashcards ADD position INT NULL;
GO
IF OBJECT_ID('FK_flashcards_deck') IS NULL
    ALTER TABLE flashcards ADD CONSTRAINT FK_flashcards_deck FOREIGN KEY (deck_id) REFERENCES flashcard_decks(deck_id) ON DELETE CASCADE;
GO

/* ---------------------------------------------------------------------------
   6. chat history — course scope + attachments
   --------------------------------------------------------------------------- */
IF COL_LENGTH('chat_history', 'course_id')       IS NULL ALTER TABLE chat_history ADD course_id INT NULL;
IF COL_LENGTH('chat_history', 'attachment_url')  IS NULL ALTER TABLE chat_history ADD attachment_url NVARCHAR(500) NULL;
IF COL_LENGTH('chat_history', 'attachment_name') IS NULL ALTER TABLE chat_history ADD attachment_name NVARCHAR(260) NULL;
IF COL_LENGTH('chat_history', 'attachment_kind') IS NULL ALTER TABLE chat_history ADD attachment_kind NVARCHAR(20) NULL;
GO

/* ---------------------------------------------------------------------------
   7. new feature tables
   --------------------------------------------------------------------------- */
IF OBJECT_ID('bookmarks') IS NULL
CREATE TABLE bookmarks (
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    material_id INT NOT NULL REFERENCES materials(material_id),
    created_at  DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_bookmarks PRIMARY KEY (user_id, material_id)
);

IF OBJECT_ID('recent_searches') IS NULL
CREATE TABLE recent_searches (
    search_id   INT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    query_text  NVARCHAR(200) NOT NULL,
    searched_at DATETIME2 NOT NULL DEFAULT GETDATE()
);

IF OBJECT_ID('user_settings') IS NULL
CREATE TABLE user_settings (
    user_id             INT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    theme               NVARCHAR(10) NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
    study_notifications BIT NOT NULL DEFAULT 1,
    weekly_goal_hours   INT NOT NULL DEFAULT 5
);

-- Study time log: one row per study activity (quiz, tutor, summary, flashcards...).
IF OBJECT_ID('study_activity') IS NULL
CREATE TABLE study_activity (
    activity_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    course_id   INT NULL REFERENCES courses(course_id),
    material_id INT NULL REFERENCES materials(material_id),
    activity    NVARCHAR(30) NOT NULL,
    seconds     INT NOT NULL DEFAULT 0,
    created_at  DATETIME2 NOT NULL DEFAULT GETDATE()
);

IF OBJECT_ID('password_resets') IS NULL
CREATE TABLE password_resets (
    reset_id    INT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash  NVARCHAR(128) NOT NULL,
    expires_at  DATETIME2 NOT NULL,
    used_at     DATETIME2 NULL,
    created_at  DATETIME2 NOT NULL DEFAULT GETDATE()
);

-- "Allow all future uploads from this account": teacher trusts a student's public uploads.
IF OBJECT_ID('upload_trust') IS NULL
CREATE TABLE upload_trust (
    teacher_id  INT NOT NULL REFERENCES teachers(teacher_id),
    student_id  INT NOT NULL REFERENCES students(student_id),
    created_at  DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT PK_upload_trust PRIMARY KEY (teacher_id, student_id)
);
GO

/* ---------------------------------------------------------------------------
   8. helpful indexes
   --------------------------------------------------------------------------- */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_materials_allocation')
    CREATE INDEX idx_materials_allocation ON materials(allocation_id, visibility);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_materials_offered')
    CREATE INDEX idx_materials_offered ON materials(offered_id, visibility);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_notifications_user')
    CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_study_activity_user')
    CREATE INDEX idx_study_activity_user ON study_activity(user_id, created_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_recent_searches_user')
    CREATE INDEX idx_recent_searches_user ON recent_searches(user_id, searched_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_topics_course_session')
    CREATE INDEX idx_topics_course_session ON topics(course_id, session_id, week_no);
GO

/* ---------------------------------------------------------------------------
   9. DATA — shared sign-in password for every account
      Password: Curio@123   (bcrypt, cost 12)
      Only replaces placeholder (non-bcrypt) hashes, so passwords changed
      later are kept if you run this file again.
   --------------------------------------------------------------------------- */
UPDATE users
SET password_hash = '$2b$12$1IWpATVJ3EI8WdtcCadfCeIP8ZY7yYfq6.rUWoaPERJtt55XEtAW2'
WHERE password_hash NOT LIKE '$2b$12$%' OR LEN(password_hash) <> 60;
GO

PRINT 'Migration 001_app_features completed.';
GO
