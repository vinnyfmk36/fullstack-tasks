import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskList } from "./components/TaskList";
import type { Task } from "./types";

const tasks: Task[] = [
  {
    id: 1,
    title: "Learn React",
    description: "Go through the official tutorial.",
    status: "todo",
    priority: "high",
    createdAt: "2026-12-10T00:00:00.000Z",
    updatedAt: "2026-12-10T00:00:00.000Z",
  },
  {
    id: 2,
    title: "Ship v1",
    description: null,
    status: "done",
    priority: "medium",
    createdAt: "2026-12-10T00:00:00.000Z",
    updatedAt: "2026-12-10T00:00:00.000Z",
  },
];

describe("TaskList", () => {
  it("shows each task with its priority and status", () => {
    render(
      <TaskList tasks={tasks} onToggleDone={vi.fn()} onStatusChange={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByText("Learn React")).toBeInTheDocument();
    expect(screen.getByText("Ship v1")).toBeInTheDocument();
    expect(screen.getByText("High priority")).toBeInTheDocument();
    expect(screen.getByText("Go through the official tutorial.")).toBeInTheDocument();
  });

  it("calls onToggleDone when the checkbox is clicked", () => {
    const onToggleDone = vi.fn();
    render(
      <TaskList tasks={tasks} onToggleDone={onToggleDone} onStatusChange={vi.fn()} onDelete={vi.fn()} />,
    );
    const checkboxes = screen.getAllByRole("checkbox");
    fireEvent.click(checkboxes[0]);
    expect(onToggleDone).toHaveBeenCalledWith(tasks[0]);
  });

  it("shows an empty state when there are no tasks", () => {
    render(
      <TaskList tasks={[]} onToggleDone={vi.fn()} onStatusChange={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByText("No tasks yet. Add your first task above.")).toBeInTheDocument();
  });
});
