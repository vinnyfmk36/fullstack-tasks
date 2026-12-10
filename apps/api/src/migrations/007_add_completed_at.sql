ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
-- Tasks already done get their last update as the completion time, so the
-- productivity chart has history from day one instead of starting empty.
UPDATE tasks SET completed_at = updated_at WHERE status = 'done' AND completed_at IS NULL;
