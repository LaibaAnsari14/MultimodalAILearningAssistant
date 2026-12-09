-- 005: topics teachers include in / exclude from an exam.
-- Applied automatically at backend start-up (app/services/schema.py); running it here is optional.
-- By default an exam covers the common topics of its weeks. One row per topic a teacher
-- changed: included = 1 adds it (from any week), included = 0 removes it. Shared by every
-- section of the course.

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
);
GO
