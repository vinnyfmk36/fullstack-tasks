# fullstack-tasks

[![CI](https://github.com/vinnyfmk36/fullstack-tasks/actions/workflows/ci.yml/badge.svg)](https://github.com/vinnyfmk36/fullstack-tasks/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node](https://img.shields.io/badge/node-22-brightgreen.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)

A small task manager in TypeScript, React and Node.

![Screenshot](docs/screenshot.png)

## Why I built this

I work with Python APIs and data every day, and I wanted the same kind of project in the stack junior fullstack jobs ask for. So I built this one from scratch: React on the front, Node and Postgres on the back, and tests that run in CI.

## What should I do next?

I kept opening my task list and not knowing where to start, so I added a small card that answers that question. It picks one task with a simple rule: highest priority first, oldest first, and finish what you already started. It also says why it picked that task, in plain words. No machine learning here, just a rule I can explain in one sentence.

## Features

- Add a task in seconds, with a title, notes and priority
- Tells you what to do next, with the reason in plain words
- Check a task off, or move it back to todo
- Find a task fast with search, status and priority filters
- Change status and priority from the list, no extra page
- Works with Postgres, or with no database at all for a quick try

## Quick start

```bash
git clone https://github.com/vinnyfmk36/fullstack-tasks.git
cd fullstack-tasks
npm install
npm run dev:api
npm run dev:web
```

Run the last two commands in two terminals. Then open http://localhost:5173. No database needed: without `DATABASE_URL` the API keeps tasks in memory and loads three starter tasks.

With Docker (Postgres + API):

```bash
docker compose up --build
npm run dev:web
```

The web app still runs on your machine for now, not in Docker.

## API

```bash
# Create a task
curl -X POST http://localhost:3001/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Buy milk", "priority": "high"}'

# List tasks, filtered
curl "http://localhost:3001/api/tasks?status=todo&priority=high"
```

Endpoints: `GET /health`, `GET /api/tasks`, `GET /api/tasks/:id`, `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`. Filters are `status` (`todo`, `in_progress`, `done`), `priority` (`low`, `medium`, `high`) and `q` for search. Bad input returns 400, unknown id returns 404.

## Architecture

```mermaid
flowchart LR
    Browser["Browser"] --> Web["React + Vite<br/>apps/web"]
    Web -->|"fetch /api/tasks"| API["Express API<br/>apps/api"]
    API --> Store["TaskStore"]
    Store -->|"DATABASE_URL set"| PG[("PostgreSQL 16")]
    Store -->|"no DATABASE_URL"| Mem["In-memory store"]
```

The frontend talks to the API over HTTP and nothing else. The API keeps all task logic behind one `TaskStore` interface, so the Postgres store and the in-memory store can be swapped without touching the routes. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full request flow.

## Project structure

```
.
├── .github/workflows/ci.yml
├── apps
│   ├── api/                  # Express API, plain SQL, tests
│   │   ├── src
│   │   │   ├── migrations/001_create_tasks.sql
│   │   │   ├── routes/tasks.ts
│   │   │   ├── app.ts
│   │   │   ├── index.ts
│   │   │   ├── migrate.ts
│   │   │   ├── migration.ts
│   │   │   ├── seed.ts
│   │   │   ├── seed-data.ts
│   │   │   ├── store.ts
│   │   │   ├── tasks.test.ts
│   │   │   └── types.ts
│   │   ├── .env.example
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vitest.config.ts
│   └── web/                  # React + Vite frontend
│       ├── src
│       │   ├── components/NextTaskCard.tsx
│       │   ├── components/TaskForm.tsx
│       │   ├── components/TaskList.tsx
│       │   ├── App.tsx
│       │   ├── App.test.tsx
│       │   ├── api.ts
│       │   ├── index.css
│       │   ├── main.tsx
│       │   ├── nextTask.ts
│       │   ├── nextTask.test.ts
│       │   ├── test-setup.ts
│       │   ├── types.ts
│       │   └── vite-env.d.ts
│       ├── .env.example
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── vitest.config.ts
├── docs
│   ├── ARCHITECTURE.md
│   └── screenshot.png
├── CONTRIBUTING.md
├── docker-compose.yml
├── LICENSE
└── README.md
```

## Roadmap

- Login, so tasks are not shared with anyone who can reach the API
- Live demo link, once the API and web app are deployed
- Due dates and task ordering
- Run the web app in Docker too, with `docker compose up` starting everything

## Contributing

```bash
npm run typecheck
npm test
```

Run both before you push. Found a bug or want a feature? Open an issue first and say what you want to change. Details in [CONTRIBUTING.md](CONTRIBUTING.md).

## About me

I am Vinicius Fernandes, a developer from Rio Grande, RS, Brazil. I am looking for junior fullstack roles, remote, and I am building projects in public to show how I work. If you want to talk about this project or a role, write to me at viniciusfmk36@gmail.com or find me on LinkedIn at https://www.linkedin.com/in/viniciusfmk36/.

## License

MIT. See [LICENSE](LICENSE).
