import { Pool } from "pg";
import type { Task, TaskInput, TaskPriority, TaskStatus } from "./types.js";

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  q?: string;
}

export interface TaskStore {
  list(filters: TaskFilters): Promise<Task[]>;
  get(id: number): Promise<Task | null>;
  create(input: TaskInput): Promise<Task>;
  update(id: number, input: Partial<TaskInput>): Promise<Task | null>;
  remove(id: number): Promise<boolean>;
  seedIfEmpty(tasks: TaskInput[]): Promise<void>;
}

/** In-memory store used when DATABASE_URL is not set (local dev and tests). */
export class MemoryTaskStore implements TaskStore {
  private tasks: Task[] = [];
  private nextId = 1;

  async list(filters: TaskFilters): Promise<Task[]> {
    return this.tasks
      .filter((t) => !filters.status || t.status === filters.status)
      .filter((t) => !filters.priority || t.priority === filters.priority)
      .filter(
        (t) =>
          !filters.q ||
          t.title.toLowerCase().includes(filters.q.toLowerCase()) ||
          (t.description ?? "").toLowerCase().includes(filters.q.toLowerCase()),
      )
      .sort((a, b) => b.id - a.id);
  }

  async get(id: number): Promise<Task | null> {
    return this.tasks.find((t) => t.id === id) ?? null;
  }

  async create(input: TaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task = {
      id: this.nextId++,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.push(task);
    return task;
  }

  async update(id: number, input: Partial<TaskInput>): Promise<Task | null> {
    const task = await this.get(id);
    if (!task) return null;
    if (input.title !== undefined) task.title = input.title;
    if (input.description !== undefined) task.description = input.description;
    if (input.status !== undefined) task.status = input.status;
    if (input.priority !== undefined) task.priority = input.priority;
    task.updatedAt = new Date().toISOString();
    return task;
  }

  async remove(id: number): Promise<boolean> {
    const before = this.tasks.length;
    this.tasks = this.tasks.filter((t) => t.id !== id);
    return this.tasks.length < before;
  }

  async seedIfEmpty(tasks: TaskInput[]): Promise<void> {
    if (this.tasks.length === 0) {
      for (const t of tasks) await this.create(t);
    }
  }
}

function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as number,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    createdAt: (row.created_at as Date).toISOString(),
    updatedAt: (row.updated_at as Date).toISOString(),
  };
}

/** PostgreSQL store. Plain SQL, no ORM. Table is created by migrations/001_create_tasks.sql. */
export class PgTaskStore implements TaskStore {
  constructor(private pool: Pool) {}

  async list(filters: TaskFilters): Promise<Task[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    if (filters.status) {
      values.push(filters.status);
      conditions.push(`status = $${values.length}`);
    }
    if (filters.priority) {
      values.push(filters.priority);
      conditions.push(`priority = $${values.length}`);
    }
    if (filters.q) {
      values.push(`%${filters.q}%`);
      conditions.push(`(title ILIKE $${values.length} OR description ILIKE $${values.length})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await this.pool.query(
      `SELECT id, title, description, status, priority, created_at, updated_at
       FROM tasks ${where} ORDER BY id DESC`,
      values,
    );
    return rows.map(rowToTask);
  }

  async get(id: number): Promise<Task | null> {
    const { rows } = await this.pool.query(
      "SELECT id, title, description, status, priority, created_at, updated_at FROM tasks WHERE id = $1",
      [id],
    );
    return rows.length ? rowToTask(rows[0]) : null;
  }

  async create(input: TaskInput): Promise<Task> {
    const { rows } = await this.pool.query(
      `INSERT INTO tasks (title, description, status, priority)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, description, status, priority, created_at, updated_at`,
      [input.title, input.description ?? null, input.status ?? "todo", input.priority ?? "medium"],
    );
    return rowToTask(rows[0]);
  }

  async update(id: number, input: Partial<TaskInput>): Promise<Task | null> {
    const current = await this.get(id);
    if (!current) return null;
    const { rows } = await this.pool.query(
      `UPDATE tasks
       SET title = $1, description = $2, status = $3, priority = $4, updated_at = now()
       WHERE id = $5
       RETURNING id, title, description, status, priority, created_at, updated_at`,
      [
        input.title ?? current.title,
        input.description !== undefined ? input.description : current.description,
        input.status ?? current.status,
        input.priority ?? current.priority,
        id,
      ],
    );
    return rowToTask(rows[0]);
  }

  async remove(id: number): Promise<boolean> {
    const { rowCount } = await this.pool.query("DELETE FROM tasks WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }

  async seedIfEmpty(tasks: TaskInput[]): Promise<void> {
    const { rows } = await this.pool.query("SELECT COUNT(*) AS count FROM tasks");
    if (Number(rows[0].count) === 0) {
      for (const t of tasks) await this.create(t);
    }
  }
}

export function createStore(): TaskStore {
  const url = process.env.DATABASE_URL;
  if (!url) return new MemoryTaskStore();
  return new PgTaskStore(new Pool({ connectionString: url }));
}
