import type { TaskInput } from "./types.js";

/** Starter tasks, so the app is not empty on first run. */
export const seedTasks: TaskInput[] = [
  {
    title: "Finish the fullstack-tasks README",
    description: "Explain what the app does, how to run it, and what is still missing.",
    status: "in_progress",
    priority: "high",
  },
  {
    title: "Add a task from the frontend",
    description: "Use the form on the homepage and check it appears in the list.",
    status: "todo",
    priority: "medium",
  },
  {
    title: "Try the filters",
    description: "Filter by status and priority, then mark a task as done.",
    status: "todo",
    priority: "low",
  },
];
