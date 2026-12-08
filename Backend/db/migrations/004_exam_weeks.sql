-- 004: exam weeks chosen by the course's teachers.
-- Applied automatically at backend start-up (app/services/schema.py); running it here is optional.
-- One row per course + session + exam, only when a teacher changed the default
-- (mid-term weeks 1-8, final weeks 9-16). Shared by every section of the course.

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
);
GO
