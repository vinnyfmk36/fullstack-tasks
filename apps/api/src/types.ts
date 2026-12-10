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

export function isStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && (STATUSES as string[]).includes(value);
}

export function isPriority(value: unknown): value is TaskPriority {
  return typeof value === "string" && (PRIORITIES as string[]).includes(value);
}
