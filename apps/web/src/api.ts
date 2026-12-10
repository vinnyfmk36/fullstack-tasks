import type { RepeatRule, Task, TaskPriority, TaskStatus } from "./types";

const API_URL = import.meta.env.VITE_API_URL as string | undefined ?? "http://localhost:3001";

const TOKEN_KEY = "fullstack-tasks-token";
const EMAIL_KEY = "fullstack-tasks-email";

export interface AuthResponse {
  token: string;
  user: { id: number; email: string };
}

export interface SavedAuth {
  token: string;
  email: string;
}

export function readAuth(): SavedAuth | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const email = localStorage.getItem(EMAIL_KEY);
  return token && email ? { token, email } : null;
}

export function saveAuth(token: string, email: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EMAIL_KEY, email);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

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

function authHeaders(): Record<string, string> {
  const token = readAuth()?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function postAuth(path: string, email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handle<AuthResponse>(res);
}

export function register(email: string, password: string): Promise<AuthResponse> {
  return postAuth("/api/auth/register", email, password);
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return postAuth("/api/auth/login", email, password);
}

/** One click, no password: logs into the shared demo account (demo@fullstack-tasks.app). */
export async function enterDemo(): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/auth/demo`, { method: "POST" });
  return handle<AuthResponse>(res);
}

/** Loads the starter tasks into the logged-in account, only when the list is empty. */
export async function seedExampleTasks(): Promise<Task[]> {
  const res = await fetch(`${API_URL}/api/tasks/seed`, {
    method: "POST",
    headers: authHeaders(),
  });
  return handle<Task[]>(res);
}

export async function fetchTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.q) params.set("q", filters.q);
  const query = params.toString();
  const res = await fetch(`${API_URL}/api/tasks${query ? `?${query}` : ""}`, {
    headers: authHeaders(),
  });
  return handle<Task[]>(res);
}

export async function createTask(input: {
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string | null;
  parentId?: number | null;
  repeat?: RepeatRule;
}): Promise<Task> {
  const res = await fetch(`${API_URL}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(input),
  });
  return handle<Task>(res);
}

export async function updateTask(
  id: number,
  input: {
    status?: TaskStatus;
    title?: string;
    description?: string | null;
    priority?: TaskPriority;
    dueDate?: string | null;
    repeat?: RepeatRule;
  },
): Promise<Task> {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(input),
  });
  return handle<Task>(res);
}

export async function deleteTask(id: number): Promise<void> {
  const res = await fetch(`${API_URL}/api/tasks/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok && res.status !== 204) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${res.status}).`);
  }
}
