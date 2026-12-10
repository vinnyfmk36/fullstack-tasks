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

/** The shared demo account. Anyone can open it from the login screen, so
 *  nothing private should ever go in it. */
export const DEMO_EMAIL = "demo@fullstack-tasks.app";

/**
 * Five example tasks for the demo account, with due dates relative to today
 * so the demo always shows one overdue, one due today, one in progress and
 * one already done. Built by a function (not a constant) for that reason.
 */
export function demoTasks(now = new Date()): TaskInput[] {
  const day = (offset: number): string => {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  return [
    {
      title: "Reply to the recruiter from Harmony",
      description: "They asked for a quick intro call this week — confirm a time.",
      status: "in_progress",
      priority: "high",
      dueDate: day(0),
    },
    {
      title: "Finish the portfolio README",
      description: "Add the live demo link and the screenshot, then push.",
      status: "todo",
      priority: "high",
      dueDate: day(-1),
    },
    {
      title: "Prepare the English interview pitch",
      description: "Practice the one-minute version out loud, twice.",
      status: "todo",
      priority: "medium",
      dueDate: day(1),
    },
    {
      title: "Review the pull request from the study group",
      description: "Small change, mostly tests. Leave a comment either way.",
      status: "todo",
      priority: "low",
      dueDate: day(3),
    },
    {
      title: "Set up the project board",
      description: "Columns for todo, in progress and done.",
      status: "done",
      priority: "medium",
      dueDate: day(-2),
    },
  ];
}
