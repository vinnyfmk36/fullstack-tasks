import { Pool } from "pg";
import type { RepeatRule, Task, TaskInput, TaskPriority, TaskStatus } from "./types.js";

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  q?: string;
}

/**
 * Tasks are always scoped to one user: every method takes the owner's
 * userId first, so one account can never see another account's tasks.
 */
export interface TaskStore {
  list(userId: number, filters: TaskFilters): Promise<Task[]>;
  get(userId: number, id: number): Promise<Task | null>;
  create(userId: number, input: TaskInput): Promise<Task>;
  update(userId: number, id: number, input: Partial<TaskInput>): Promise<Task | null>;
  remove(userId: number, id: number): Promise<boolean>;
  seedIfEmpty(userId: number, tasks: TaskInput[]): Promise<void>;
}

/** In-memory store used when DATABASE_URL is not set (local dev and tests). */
export class MemoryTaskStore implements TaskStore {
  private tasks: (Task & { userId: number })[] = [];
  private nextId = 1;

  async list(userId: number, filters: TaskFilters): Promise<Task[]> {
    return this.tasks
      .filter((t) => t.userId === userId)
      .filter((t) => !filters.status || t.status === filters.status)
      .filter((t) => !filters.priority || t.priority === filters.priority)
      .filter(
        (t) =>
          !filters.q ||
          t.title.toLowerCase().includes(filters.q.toLowerCase()) ||
          (t.description ?? "").toLowerCase().includes(filters.q.toLowerCase()),
      )
      .sort((a, b) => b.id - a.id)
      .map(stripOwner);
  }

  async get(userId: number, id: number): Promise<Task | null> {
    const task = this.tasks.find((t) => t.userId === userId && t.id === id);
    return task ? stripOwner(task) : null;
  }

  async create(userId: number, input: TaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task & { userId: number } = {
      id: this.nextId++,
      userId,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      dueDate: input.dueDate ?? null,
      parentId: input.parentId ?? null,
      repeat: input.repeat ?? "none",
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.push(task);
    return stripOwner(task);
  }

  async update(userId: number, id: number, input: Partial<TaskInput>): Promise<Task | null> {
    const task = this.tasks.find((t) => t.userId === userId && t.id === id);
    if (!task) return null;
    if (input.title !== undefined) task.title = input.title;
    if (input.description !== undefined) task.description = input.description;
    if (input.status !== undefined) task.status = input.status;
    if (input.priority !== undefined) task.priority = input.priority;
    if (input.dueDate !== undefined) task.dueDate = input.dueDate;
    if (input.parentId !== undefined) task.parentId = input.parentId;
    if (input.repeat !== undefined) task.repeat = input.repeat;
    task.updatedAt = new Date().toISOString();
    return stripOwner(task);
  }

  async remove(userId: number, id: number): Promise<boolean> {
    const before = this.tasks.length;
    // Deleting a parent also deletes its subtasks, like the database does.
    const ids = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const t of this.tasks) {
        if (t.parentId !== null && ids.has(t.parentId) && !ids.has(t.id)) {
          ids.add(t.id);
          grew = true;
        }
      }
    }
    this.tasks = this.tasks.filter((t) => !(t.userId === userId && ids.has(t.id)));
    return this.tasks.length < before;
  }

  async seedIfEmpty(userId: number, tasks: TaskInput[]): Promise<void> {
    if (this.tasks.filter((t) => t.userId === userId).length === 0) {
      for (const t of tasks) await this.create(userId, t);
    }
  }
}

function stripOwner(task: Task & { userId: number }): Task {
  const { userId: _userId, ...rest } = task;
  return rest;
}

function rowToTask(row: Record<string, unknown>): Task {
  // pg returns DATE columns as Date objects (midnight UTC); keep only the date part.
  const due = row.due_date as Date | string | null;
  const dueDate = due instanceof Date ? due.toISOString().slice(0, 10) : (due ?? null);
  return {
    id: row.id as number,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    dueDate,
    parentId: (row.parent_id as number | null) ?? null,
    repeat: (row.repeat as RepeatRule) ?? "none",
    createdAt: (row.created_at as Date).toISOString(),
    updatedAt: (row.updated_at as Date).toISOString(),
  };
}

const TASK_COLUMNS =
  "id, title, description, status, priority, due_date, parent_id, repeat, created_at, updated_at";

/** PostgreSQL store. Plain SQL, no ORM. Tables are created by migrations 001 and 002. */
export class PgTaskStore implements TaskStore {
  constructor(private pool: Pool) {}

  async list(userId: number, filters: TaskFilters): Promise<Task[]> {
    const conditions: string[] = ["user_id = $1"];
    const values: unknown[] = [userId];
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
    const { rows } = await this.pool.query(
      `SELECT ${TASK_COLUMNS}
       FROM tasks WHERE ${conditions.join(" AND ")} ORDER BY id DESC`,
      values,
    );
    return rows.map(rowToTask);
  }

  async get(userId: number, id: number): Promise<Task | null> {
    const { rows } = await this.pool.query(
      `SELECT ${TASK_COLUMNS} FROM tasks WHERE id = $1 AND user_id = $2`,
      [id, userId],
    );
    return rows.length ? rowToTask(rows[0]) : null;
  }

  async create(userId: number, input: TaskInput): Promise<Task> {
    const { rows } = await this.pool.query(
      `INSERT INTO tasks (user_id, title, description, status, priority, due_date, parent_id, repeat)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING ${TASK_COLUMNS}`,
      [
        userId,
        input.title,
        input.description ?? null,
        input.status ?? "todo",
        input.priority ?? "medium",
        input.dueDate ?? null,
        input.parentId ?? null,
        input.repeat ?? "none",
      ],
    );
    return rowToTask(rows[0]);
  }

  async update(userId: number, id: number, input: Partial<TaskInput>): Promise<Task | null> {
    const current = await this.get(userId, id);
    if (!current) return null;
    const { rows } = await this.pool.query(
      `UPDATE tasks
       SET title = $1, description = $2, status = $3, priority = $4, due_date = $5,
           parent_id = $6, repeat = $7, updated_at = now()
       WHERE id = $8 AND user_id = $9
       RETURNING ${TASK_COLUMNS}`,
      [
        input.title ?? current.title,
        input.description !== undefined ? input.description : current.description,
        input.status ?? current.status,
        input.priority ?? current.priority,
        input.dueDate !== undefined ? input.dueDate : current.dueDate,
        input.parentId !== undefined ? input.parentId : current.parentId,
        input.repeat !== undefined ? input.repeat : current.repeat,
        id,
        userId,
      ],
    );
    return rowToTask(rows[0]);
  }

  async remove(userId: number, id: number): Promise<boolean> {
    const { rowCount } = await this.pool.query("DELETE FROM tasks WHERE id = $1 AND user_id = $2", [
      id,
      userId,
    ]);
    return (rowCount ?? 0) > 0;
  }

  async seedIfEmpty(userId: number, tasks: TaskInput[]): Promise<void> {
    const { rows } = await this.pool.query("SELECT COUNT(*) AS count FROM tasks WHERE user_id = $1", [
      userId,
    ]);
    if (Number(rows[0].count) === 0) {
      for (const t of tasks) await this.create(userId, t);
    }
  }
}

export function createStore(): TaskStore {
  const url = process.env.DATABASE_URL;
  if (!url) return new MemoryTaskStore();
  return new PgTaskStore(new Pool({ connectionString: url }));
}
