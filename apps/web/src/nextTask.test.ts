import { describe, expect, it } from "vitest";
import { pickNextTask } from "./nextTask";
import type { Task } from "./types";

function task(overrides: Partial<Task> & { id: number }): Task {
  return {
    title: `Task ${overrides.id}`,
    description: null,
    status: "todo",
    priority: "medium",
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
    ...overrides,
  };
}

describe("pickNextTask", () => {
  it("high priority beats medium priority", () => {
    const result = pickNextTask([
      task({ id: 1, priority: "medium", createdAt: "2026-12-10T08:00:00.000Z" }),
      task({ id: 2, priority: "high", createdAt: "2026-12-10T09:00:00.000Z" }),
    ]);
    expect(result?.task.id).toBe(2);
    expect(result?.reason).toBe("High priority and the oldest unfinished task");
  });

  it("the oldest task wins when priority is tied", () => {
    const result = pickNextTask([
      task({ id: 1, priority: "medium", createdAt: "2026-12-10T09:00:00.000Z" }),
      task({ id: 2, priority: "medium", createdAt: "2026-12-10T08:00:00.000Z" }),
    ]);
    expect(result?.task.id).toBe(2);
  });

  it("an in progress task beats a todo task at the same priority", () => {
    const result = pickNextTask([
      task({ id: 1, priority: "high", status: "todo", createdAt: "2026-12-10T08:00:00.000Z" }),
      task({ id: 2, priority: "high", status: "in_progress", createdAt: "2026-12-10T09:00:00.000Z" }),
    ]);
    expect(result?.task.id).toBe(2);
    expect(result?.reason).toBe("Already in progress, finish it first");
  });

  it("ignores done tasks, even a high priority one", () => {
    const result = pickNextTask([
      task({ id: 1, priority: "high", status: "done", createdAt: "2026-12-10T08:00:00.000Z" }),
      task({ id: 2, priority: "low", status: "todo", createdAt: "2026-12-10T09:00:00.000Z" }),
    ]);
    expect(result?.task.id).toBe(2);
    expect(result?.reason).toBe("Low priority and the oldest unfinished task");
  });

  it("returns null when every task is done", () => {
    const result = pickNextTask([
      task({ id: 1, priority: "high", status: "done" }),
      task({ id: 2, priority: "low", status: "done" }),
    ]);
    expect(result).toBeNull();
  });

  it("returns null for an empty list", () => {
    expect(pickNextTask([])).toBeNull();
  });
});
