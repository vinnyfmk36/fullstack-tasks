import type { Task, TaskPriority, TaskStatus } from "./types";

const API_URL = import.meta.env.VITE_API_URL as string | undefined ?? "http://localhost:3001";

export interface TaskFilters {
  status?: TaskStatus | "";
  priority?: TaskPriority | "";
  q?: string;
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${res.status}).`);
  }
  return (await res.json()) as T;
}

export async function fetchTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.q) params.set("q", filters.q);
  const query = params.toString();
  const res = await fetch(`${API_URL}/api/tasks${query ? `?${query}` : ""}`);
  return handle<Task[]>(res);
}

export async function createTask(input: {
  title: string;
  description?: string;
  priority: TaskPriority;
}): Promise<Task> {
  const res = await fetch(`${API_URL}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handle<Task>(res);
}

export async function updateTask(
  id: number,
  input: { status?: TaskStatus; title?: string; priority?: TaskPriority },
): Promise<Task> {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return handle<Task>(res);
}

export async function deleteTask(id: number): Promise<void> {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${res.status}).`);
  }
}
