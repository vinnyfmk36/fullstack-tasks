import { useCallback, useEffect, useMemo, useState } from "react";
import {
  clearAuth,
  createTask,
  deleteTask,
  fetchTasks,
  readAuth,
  saveAuth,
  updateTask,
  type SavedAuth,
} from "./api";
import { AuthForm } from "./components/AuthForm";
import { NextTaskCard } from "./components/NextTaskCard";
import { TaskForm } from "./components/TaskForm";
import { TaskList } from "./components/TaskList";
import { pickNextTask } from "./nextTask";
import type { Task, TaskPriority, TaskStatus } from "./types";

function isAuthError(err: unknown): boolean {
  return err instanceof Error && err.message.startsWith("Please log in");
}

export function App() {
  const [auth, setAuth] = useState<SavedAuth | null>(() => readAuth());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Wait for the user to stop typing before searching, so one keystroke
  // does not fire two API calls (filtered list + unfiltered list).
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    if (!auth) return;
    setLoading(true);
    setError("");
    try {
      const [data, unfiltered] = await Promise.all([
        fetchTasks({
          status: statusFilter,
          priority: priorityFilter,
          q: debouncedSearch.trim() || undefined,
        }),
        fetchTasks(),
      ]);
      setTasks(data);
      setAllTasks(unfiltered);
    } catch (err) {
      if (isAuthError(err)) {
        clearAuth();
        setAuth(null);
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load tasks.");
    } finally {
      setLoading(false);
    }
  }, [auth, statusFilter, priorityFilter, debouncedSearch]);

  const nextTask = useMemo(() => pickNextTask(allTasks), [allTasks]);

  useEffect(() => {
    void load();
  }, [load]);

  function handleAuth(email: string, token: string) {
    saveAuth(token, email);
    setAuth({ token, email });
  }

  function handleLogout() {
    clearAuth();
    setAuth(null);
    setTasks([]);
    setAllTasks([]);
    setError("");
  }

  async function handleCreate(input: { title: string; description: string; priority: TaskPriority }) {
    try {
      await createTask(input);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the task.");
    }
  }

  async function handleToggleDone(task: Task) {
    const next: TaskStatus = task.status === "done" ? "todo" : "done";
    try {
      await updateTask(task.id, { status: next });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the task.");
    }
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    try {
      await updateTask(task.id, { status });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the task.");
    }
  }

  async function handleDelete(task: Task) {
    try {
      await deleteTask(task.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the task.");
    }
  }

  async function handleStartNext(taskId: number) {
    try {
      await updateTask(taskId, { status: "in_progress" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the task.");
    }
  }

  async function handleMarkDoneNext(taskId: number) {
    try {
      await updateTask(taskId, { status: "done" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the task.");
    }
  }

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <span className="logo-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M4 10.5l4 4 8-9"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <h1>fullstack-tasks</h1>
            <p>
              {auth
                ? "Your tasks, private to your account."
                : "A small task manager. Log in to see your tasks."}
            </p>
          </div>
          {auth ? (
            <div className="app-header-actions">
              <span className="app-header-email">{auth.email}</span>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </header>
      <main className="app">
        {!auth ? (
          <div className="auth-layout">
            <div className="auth-hero">
              <span className="logo-mark" aria-hidden="true">
                <svg width="30" height="30" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M4 10.5l4 4 8-9"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h2>Get things done, one task at a time.</h2>
              <p>A small task manager with priorities and a next-task pick, built to learn the stack properly.</p>
              <div className="auth-features">
                <span className="auth-feature">
                  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" stroke="#e34432" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Private accounts
                </span>
                <span className="auth-feature">
                  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" stroke="#e34432" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Smart priorities
                </span>
                <span className="auth-feature">
                  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" stroke="#e34432" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Next-task pick
                </span>
              </div>
            </div>
            <AuthForm onAuth={handleAuth} />
          </div>
        ) : (
          <>
            <section className="card">
              <h2>Add a task</h2>
              <TaskForm onCreate={handleCreate} />
            </section>

            {!loading && !error ? (
              <NextTaskCard next={nextTask} onStart={handleStartNext} onMarkDone={handleMarkDoneNext} />
            ) : null}

            <section className="card">
              <h2>Tasks</h2>
              <div className="filters">
                <div className="field">
                  <label htmlFor="search">Search</label>
                  <input
                    id="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tasks"
                  />
                </div>
                <div className="field">
                  <label htmlFor="status-filter">Status</label>
                  <select
                    id="status-filter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "")}
                  >
                    <option value="">All</option>
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="priority-filter">Priority</label>
                  <select
                    id="priority-filter"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "")}
                  >
                    <option value="">All</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              {error ? (
                <p role="alert" className="error">
                  {error}
                </p>
              ) : null}
              {loading ? (
                <p>Loading tasks…</p>
              ) : (
                <TaskList
                  tasks={tasks}
                  onToggleDone={handleToggleDone}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                />
              )}
            </section>
          </>
        )}
      </main>
      <footer className="app-footer">
        <p>fullstack-tasks — React, Node &amp; PostgreSQL. Your tasks are private to your account.</p>
      </footer>
    </>
  );
}
