import type { Pool } from "pg";

/**
 * The same SQL as migrations/001_create_tasks.sql, kept in code so the
 * compiled API (dist/) can run it without copying .sql files around.
 * If you change one, change the other.
 */
export const MIGRATION_SQL = `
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

export async function applyMigration(pool: Pool): Promise<void> {
  await pool.query(MIGRATION_SQL);
}
