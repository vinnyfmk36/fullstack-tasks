export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
export const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

/** Limits enforced by the API (400 otherwise) and by the form (maxlength). */
export const TITLE_MAX_LENGTH = 200;
export const DESCRIPTION_MAX_LENGTH = 2000;

export function isStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && (STATUSES as string[]).includes(value);
}

export function isPriority(value: unknown): value is TaskPriority {
  return typeof value === "string" && (PRIORITIES as string[]).includes(value);
}

export interface User {
  id: number;
  email: string;
  /** bcrypt hash. Never sent to the client. */
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  email: string;
}

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email };
}
