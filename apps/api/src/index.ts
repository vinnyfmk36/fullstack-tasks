import { Pool } from "pg";
import { createApp } from "./app.js";
import { applyMigration } from "./migration.js";
import { createStore } from "./store.js";
import { seedTasks } from "./seed-data.js";

const port = Number(process.env.PORT ?? 3001);

async function main(): Promise<void> {
  if (process.env.DATABASE_URL) {
    // Make `docker compose up` just work: create the table, then seed.
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      await applyMigration(pool);
    } finally {
      await pool.end();
    }
  }
  const store = createStore();
  await store.seedIfEmpty(seedTasks);
  const app = createApp(store);
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
