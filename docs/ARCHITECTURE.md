# Architecture

## Overview

```mermaid
flowchart LR
    Browser["Browser"] --> Web["React + Vite<br/>apps/web"]
    Web -->|"GET, POST, PATCH, DELETE<br/>/api/tasks"| API["Express<br/>apps/api"]
    API --> Router["tasksRouter<br/>routes/tasks.ts"]
    Router --> Store["TaskStore interface<br/>store.ts"]
    Store --> PG["PgTaskStore<br/>PostgreSQL 16"]
    Store --> Mem["MemoryTaskStore<br/>in-memory"]
```

## Request flow

1. The browser loads the React app from Vite on port 5173.
2. `App.tsx` calls `fetchTasks` in `apps/web/src/api.ts`, which builds the query string (`status`, `priority`, `q`) and fetches `${VITE_API_URL}/api/tasks`. The default is `http://localhost:3001`.
3. Express (`app.ts`) parses JSON, allows CORS, answers `GET /health`, and mounts the tasks router at `/api/tasks`.
4. `routes/tasks.ts` validates the input: a title is required on create, status must be `todo`, `in_progress` or `done`, priority must be `low`, `medium` or `high`. Bad input gets 400 with an error message, unknown id gets 404.
5. The router calls the store. The store is the only place that talks to Postgres or memory.
6. The response is JSON: one task, or a list of tasks ordered by id, newest first.

## The store layer

- `TaskStore` (`store.ts`) is an interface: `list`, `get`, `create`, `update`, `remove`, `seedIfEmpty`.
- `PgTaskStore` runs plain SQL with parameterized queries, no ORM. `list` adds `WHERE` clauses only for the filters given.
- `MemoryTaskStore` keeps tasks in an array. It is used when `DATABASE_URL` is not set, so the app and the tests run with no database.
- `createStore()` picks one: `DATABASE_URL` set means Postgres, otherwise memory.

## Migration and seed

- `apps/api/src/migrations/001_create_tasks.sql` creates the `tasks` table: `id`, `title`, `description`, `status` (`todo`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`), `created_at`, `updated_at`.
- The same SQL lives in `migration.ts` as `MIGRATION_SQL`, so the compiled API can run it without copying `.sql` files. If you change one, change the other.
- On startup with `DATABASE_URL`, `index.ts` applies the migration, then seeds. Without `DATABASE_URL`, the in-memory store is seeded. Seeding only happens when the list is empty.
- `npm run migrate` (in `apps/api`) runs the migration on its own. `npm run seed` inserts the starter tasks on its own.
- Starter tasks (`seed-data.ts`): three tasks, so the app is not empty on first run.

## Testing

- API: Vitest + Supertest, 5 tests against the in-memory store: health check, create and list, mark done and filter by status, empty title returns 400, unknown id returns 404.
- Frontend: Vitest + Testing Library, 3 tests: list shows each task with priority and status, clicking the checkbox calls back, empty state shows when there are no tasks.
- Run them with `npm test` from the repo root. No database needed.
- CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run typecheck` and `npm test` on every push and pull request to main.
