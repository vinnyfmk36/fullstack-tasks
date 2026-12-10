ALTER TABLE tasks ADD COLUMN IF NOT EXISTS repeat TEXT NOT NULL DEFAULT 'none' CHECK (repeat IN ('none', 'daily', 'weekly', 'monthly'));
