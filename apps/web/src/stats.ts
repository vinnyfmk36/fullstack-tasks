import type { Task } from "./types";

export interface TaskStats {
  total: number;
  done: number;
  open: number;
  overdue: number;
  dueToday: number;
  /** Unfinished tasks, the same pool "What should I do next?" picks from. */
  nextUp: number;
  /** Whole percent of tasks done, 0 when there are no tasks. */
  completionPct: number;
}

/** Everything the stats bar shows, computed from the tasks already loaded. */
export function computeStats(tasks: Task[], today: string): TaskStats {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const open = total - done;
  const overdue = tasks.filter(
    (t) => t.status !== "done" && t.dueDate !== null && t.dueDate < today,
  ).length;
  const dueToday = tasks.filter((t) => t.status !== "done" && t.dueDate === today).length;
  return {
    total,
    done,
    open,
    overdue,
    dueToday,
    nextUp: open,
    completionPct: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}
