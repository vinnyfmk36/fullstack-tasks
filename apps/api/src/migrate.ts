import { Pool } from "pg";
import { applyMigration } from "./migration.js";

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL is not set. Nothing to migrate (in-memory store is used).");
    return;
  }
  const pool = new Pool({ connectionString: url });
  try {
    await applyMigration(pool);
    console.log("Migration 001_create_tasks applied.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
