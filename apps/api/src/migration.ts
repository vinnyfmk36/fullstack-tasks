import type { Pool } from "pg";

/**
 * The same SQL as migrations/001_create_tasks.sql, kept in code so the
 * compiled API (dist/) can run it without copying .sql files around.
 * If you change one, change the other.
 */
const MIGRATION_001 = `
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

/**
 * The same SQL as migrations/002_add_users.sql. Adds the users table and
 * gives every task an owner (user_id). Tasks created before this migration
 * have user_id NULL and belong to nobody, so no account lists them.
 */
const MIGRATION_002 = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (char_length(btrim(email)) > 0),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS tasks_user_id_idx ON tasks (user_id);
`;

/**
 * The same SQL as migrations/003_add_due_date.sql. Adds an optional due
 * date (calendar date, no time) to tasks. Old tasks have due_date NULL.
 */
const MIGRATION_003 = `
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date DATE;
`;

/**
 * The same SQL as migrations/004_add_parent_id.sql. Lets a task be a
 * subtask of another task (one level only). Deleting a parent deletes its
 * subtasks.
 */
const MIGRATION_004 = `
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS tasks_parent_id_idx ON tasks (parent_id);
`;

/**
 * The same SQL as migrations/005_add_repeat.sql. How a task repeats after
 * it is marked done: none, daily, weekly or monthly. Default none.
 */
const MIGRATION_005 = `
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS repeat TEXT NOT NULL DEFAULT 'none' CHECK (repeat IN ('none', 'daily', 'weekly', 'monthly'));
`;

export const MIGRATIONS: { name: string; sql: string }[] = [
  { name: "001_create_tasks", sql: MIGRATION_001 },
  { name: "002_add_users", sql: MIGRATION_002 },
  { name: "003_add_due_date", sql: MIGRATION_003 },
  { name: "004_add_parent_id", sql: MIGRATION_004 },
  { name: "005_add_repeat", sql: MIGRATION_005 },
];

/** Runs every migration in order. Safe to run twice: each one is idempotent. */
export async function applyMigrations(pool: Pool): Promise<void> {
  for (const migration of MIGRATIONS) {
    await pool.query(migration.sql);
  }
}
