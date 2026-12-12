-- 006: semester calendar, upload weeks, tutor material selection.
-- Applied automatically at backend start-up (app/services/schema.py); running it here is optional.
--
-- sessions      teaching_end_date / finals_start_date / finals_end_date
--               Fall 2026: classes 31 Aug - 25 Dec = 17 weeks, final exams 26 - 31 Dec.
-- materials     week_no: the week a teacher or student picked when uploading
-- chat_history  selected_material_ids: student uploads the student chose to include
--               in the tutor's search (they are left out by default)

IF COL_LENGTH('sessions', 'teaching_end_date') IS NULL ALTER TABLE sessions ADD teaching_end_date DATE NULL;
IF COL_LENGTH('sessions', 'finals_start_date') IS NULL ALTER TABLE sessions ADD finals_start_date DATE NULL;
IF COL_LENGTH('sessions', 'finals_end_date')   IS NULL ALTER TABLE sessions ADD finals_end_date DATE NULL;
IF COL_LENGTH('materials', 'week_no')          IS NULL ALTER TABLE materials ADD week_no INT NULL;
IF COL_LENGTH('chat_history', 'selected_material_ids') IS NULL ALTER TABLE chat_history ADD selected_material_ids NVARCHAR(400) NULL;
GO

UPDATE sessions SET teaching_end_date = '2026-12-25', finals_start_date = '2026-12-26', finals_end_date = '2026-12-31'
WHERE start_date = '2026-08-31' AND teaching_end_date IS NULL;

UPDATE m SET week_no = t.week_no FROM materials m JOIN topics t ON t.topic_id = m.topic_id
WHERE m.week_no IS NULL AND t.week_no IS NOT NULL;
GO
