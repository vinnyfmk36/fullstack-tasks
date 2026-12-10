# fullstack-tasks

A small task manager I built to learn TypeScript, React and Node properly — and to show, with real code, the stack that junior fullstack jobs ask for. It is a simple app: create tasks, mark them done, filter by status and priority, edit and delete them. No login in v1.

## What it does

- Create, list, update and delete tasks (title, description, status, priority)
- Mark a task done / back to to-do
- Filter by status (`todo`, `in_progress`, `done`) and by priority (`low`, `medium`, `high`)
- Search tasks by title or description
- Seed data: three example tasks on first run, so the app is not empty

## Who it is for

For me, as practice and as a portfolio project — and for anyone who wants a tiny, readable fullstack example they can run locally in a few minutes.

## Stack

- Frontend: React 18 + TypeScript + Vite (`apps/web`)
- Backend: Node 22 + TypeScript + Express (`apps/api`)
- Database: PostgreSQL 16, plain SQL migrations, no ORM (`pg` driver)
- Tests: Vitest (+ Supertest for the API, Testing Library for the frontend)
- CI: GitHub Actions (install, typecheck, tests)

## How to run

### Option 1 — local, no database (fastest)

The API uses an in-memory store when `DATABASE_URL` is not set, so you can try the app without PostgreSQL.

```bash
npm install

# Terminal 1 — API on http://localhost:3001
npm run dev:api

# Terminal 2 — web app on http://localhost:5173
npm run dev:web
```

Open http://localhost:5173. The three seed tasks appear on first run.

### Option 2 — with PostgreSQL and Docker

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

docker compose up --build
```

This starts Postgres and the API on http://localhost:3001. The API creates the
`tasks` table and inserts the three seed tasks on first startup, so there is
no separate migration step. Then run the web app locally:

```bash
docker compose up --build
npm run dev:web
```

Open http://localhost:5173. The web app is not in Docker yet — see "What is still missing" below.

## Tests

```bash
npm test
```

This runs the API tests (health check, create + list, mark done + filter, validation, 404) and the frontend tests (task list rendering, marking done, empty state). No database is needed for the tests — the API tests use the in-memory store.

## Project structure

```
apps/
  api/   Express API, plain-SQL store, migrations, tests
  web/   React + Vite frontend
.github/workflows/ci.yml
docker-compose.yml
```

## What I learned

- How to structure a small monorepo with npm workspaces without overcomplicating it
- How to keep the API honest about validation: empty titles and invalid status/priority values return 400 with a clear message
- How to write SQL by hand (migrations, parameterized queries) instead of hiding behind an ORM — I already work with data and APIs in Python, and I wanted the same discipline in Node
- That a frontend test is only useful if it tests what the user actually does: seeing a task, checking it off, seeing the empty state

## What is still missing / next steps

- Login — v1 has no auth on purpose; anyone who can reach the API can change the tasks
- Deploy the web app and the API somewhere public, so there is a live demo link here
- A screenshot of the app in this README
- Due dates and task ordering
- Making `docker compose up` start everything, including the web app, with no manual migration step

## License

MIT — see [LICENSE](LICENSE).
