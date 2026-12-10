# Architecture

## Overview

```mermaid
flowchart LR
    Browser["Browser"] --> Web["React + Vite<br/>apps/web"]
    Web -->|"GET, POST, PATCH, DELETE<br/>/api/tasks + Bearer token"| API["Express<br/>apps/api"]
    API --> Auth["requireAuth<br/>auth.ts"]
    Auth --> Router["tasksRouter<br/>routes/tasks.ts"]
    Router --> Store["TaskStore + UserStore<br/>store.ts / users.ts"]
    Store --> PG["PgTaskStore / PgUserStore<br/>PostgreSQL 16"]
    Store --> Mem["MemoryTaskStore / MemoryUserStore<br/>in-memory"]
```

## Authentication

- `POST /api/auth/register` takes an email and a password (at least 8 characters). The password is hashed with bcrypt (10 rounds) and only the hash is stored. The email must be unique, or the API answers 409.
- `POST /api/auth/login` checks the email and password and returns a JWT, valid for 7 days, plus the public user (`id`, `email`). A wrong password and an unknown email get the same 401 message, so nobody can probe which emails exist.
- Every `/api/tasks` route runs behind `requireAuth` (`auth.ts`): it reads the `Authorization: Bearer <token>` header, verifies the JWT, and puts the user id from the token on the request. Missing or bad token gets 401.
- The token is signed with `JWT_SECRET`. Set a long random value in production. Without it the API logs a warning at startup and uses an insecure dev-only default — never deploy like that.
- The frontend keeps the token and email in `localStorage` (`api.ts`), sends the token on every API call, and shows the login form when there is no token. Logging out clears both.
- Every task belongs to one user: all store methods take the owner's `userId` first, and the Postgres queries filter on `user_id`. One account can never list, read, update or delete another account's task — from the other side, the task simply does not exist (404).

## Request flow

1. The browser loads the React app from Vite on port 5173.
2. If there is no saved login, `App.tsx` shows the login/register form (`AuthForm.tsx`). On success the token and email are saved in `localStorage`.
3. `App.tsx` calls `fetchTasks` in `apps/web/src/api.ts`, which builds the query string (`status`, `priority`, `q`), adds the Bearer token, and fetches `${VITE_API_URL}/api/tasks`. The default is `http://localhost:3001`. The search input waits 300 ms after the last keystroke before searching, so typing does not fire a request per key.
4. Express (`app.ts`) parses JSON, allows CORS, answers `GET /health`, mounts the auth router at `/api/auth`, and mounts the tasks router at `/api/tasks` behind `requireAuth`.
5. `routes/tasks.ts` validates the input: a title is required on create, titles are limited to 200 characters and descriptions to 2000, status must be `todo`, `in_progress` or `done`, priority must be `low`, `medium` or `high`. Bad input gets 400 with an error message, unknown id gets 404. The form enforces the same limits with `maxlength`.
6. The router calls the store with the logged-in user's id. The store is the only place that talks to Postgres or memory.
7. The response is JSON: one task, or a list of tasks ordered by id, newest first.

## The store layer

- `TaskStore` (`store.ts`) is an interface: `list`, `get`, `create`, `update`, `remove`, `seedIfEmpty`. Every method takes the owner's `userId` first.
- `UserStore` (`users.ts`) is an interface: `findByEmail`, `findById`, `create`.
- `PgTaskStore` / `PgUserStore` run plain SQL with parameterized queries, no ORM. `list` adds `WHERE` clauses only for the filters given, always starting with `user_id = $1`.
- `MemoryTaskStore` / `MemoryUserStore` keep users and tasks in arrays. They are used when `DATABASE_URL` is not set, so the app and the tests run with no database. Data is lost when the server restarts.
- `createStore()` / `createUserStore()` pick one: `DATABASE_URL` set means Postgres, otherwise memory.

## Migration and seed

- `apps/api/src/migrations/001_create_tasks.sql` creates the `tasks` table: `id`, `title`, `description`, `status` (`todo`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`), `created_at`, `updated_at`.
- `apps/api/src/migrations/002_add_users.sql` creates the `users` table (`id`, `email` unique, `password_hash`, `created_at`) and adds `user_id` to `tasks`, with a foreign key to `users(id)` and an index on `user_id`. Tasks created before this migration have `user_id` NULL and belong to nobody.
- The same SQL lives in `migration.ts` as `MIGRATIONS`, so the compiled API can run it without copying `.sql` files. If you change one, change the other.
- On startup with `DATABASE_URL`, `index.ts` applies both migrations in order. `npm run migrate` (in `apps/api`) runs them on their own.
- There is no auto-seed any more: tasks belong to an account, so a new account starts empty. `npm run seed` with `SEED_USER_EMAIL` loads the starter tasks (`seed-data.ts`, three tasks) into that existing account, only when its list is empty.

## Live demo

Live: the frontend runs on Vercel and the API plus Postgres on Render, with `DATABASE_URL` and `JWT_SECRET` set on the host. The README's Live demo section holds the link. The Render free plan sleeps after inactivity, so the first request after a while can take up to a minute to wake up.

## Testing

- API: Vitest + Supertest, 13 tests against the in-memory stores: health check, 401 without a token, 401 with a bad token, create and list, mark done and filter by status, per-user isolation (a second user lists nothing and gets 404 on the first user's task), empty title returns 400, title/description length limits return 400, unknown id returns 404. Auth: 4 tests — register returns a token without the password hash, duplicate email returns 409, bad email and short password return 400, login works with the right password and returns 401 for a wrong password or an unknown email.
- Frontend: Vitest + Testing Library, 10 tests: 7 for the next-task rule (including the case that caught the old dead reason branch: a single high-priority task among low ones must say "Highest priority unfinished task") and 3 for the task list (rendering, checkbox callback, empty state).
- Run them with `npm test` from the repo root. No database needed.
- CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run typecheck` and `npm test` on every push and pull request to main.
