/* ============================================================================
   CurioCortex — Migration 002: tutor conversations and lecture/topic scope
   ----------------------------------------------------------------------------
   * ADDITIVE ONLY and IDEMPOTENT (safe to run more than once).
   * The backend also applies these columns automatically on the first tutor
     request, so running this by hand is optional.

   What it adds
     chat_history     thread_id (groups messages into separate conversations),
                      topic_id (lecture or topic the question was scoped to)
   ============================================================================ */

USE CURIO_CORTEX_DB_DRAFT;
GO

IF COL_LENGTH('chat_history', 'thread_id') IS NULL ALTER TABLE chat_history ADD thread_id NVARCHAR(40) NULL;
IF COL_LENGTH('chat_history', 'topic_id')  IS NULL ALTER TABLE chat_history ADD topic_id INT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_chat_history_user_thread')
    CREATE INDEX idx_chat_history_user_thread ON chat_history (user_id, thread_id, created_at);
GO
