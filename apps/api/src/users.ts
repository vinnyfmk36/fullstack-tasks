import { Pool } from "pg";
import type { User } from "./types.js";

export interface UserStore {
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  create(email: string, passwordHash: string): Promise<User>;
}

/** In-memory store used when DATABASE_URL is not set (local dev and tests). */
export class MemoryUserStore implements UserStore {
  private users: User[] = [];
  private nextId = 1;

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findById(id: number): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async create(email: string, passwordHash: string): Promise<User> {
    const user: User = {
      id: this.nextId++,
      email,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }
}

/** PostgreSQL store. Plain SQL, no ORM. Table is created by migrations/002_add_users.sql. */
export class PgUserStore implements UserStore {
  constructor(private pool: Pool) {}

  async findByEmail(email: string): Promise<User | null> {
    const { rows } = await this.pool.query(
      "SELECT id, email, password_hash, created_at FROM users WHERE email = $1",
      [email],
    );
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async findById(id: number): Promise<User | null> {
    const { rows } = await this.pool.query(
      "SELECT id, email, password_hash, created_at FROM users WHERE id = $1",
      [id],
    );
    return rows.length ? rowToUser(rows[0]) : null;
  }

  async create(email: string, passwordHash: string): Promise<User> {
    const { rows } = await this.pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, password_hash, created_at`,
      [email, passwordHash],
    );
    return rowToUser(rows[0]);
  }
}

function rowToUser(row: Record<string, unknown>): User {
  return {
    id: row.id as number,
    email: row.email as string,
    passwordHash: row.password_hash as string,
    createdAt: (row.created_at as Date).toISOString(),
  };
}

export function createUserStore(): UserStore {
  const url = process.env.DATABASE_URL;
  if (!url) return new MemoryUserStore();
  return new PgUserStore(new Pool({ connectionString: url }));
}
