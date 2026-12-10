import { createStore } from "./store.js";
import { seedTasks } from "./seed-data.js";

async function main(): Promise<void> {
  const store = createStore();
  await store.seedIfEmpty(seedTasks);
  console.log("Seed data inserted (only if the task list was empty).");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
