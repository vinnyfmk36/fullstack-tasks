import type { RepeatRule } from "./types.js";

/**
 * Advances a "YYYY-MM-DD" due date by one repetition. Daily adds 1 day,
 * weekly adds 7 days, monthly adds 1 month (clamped to the last day of
 * the target month, so Jan 31 repeats to Feb 28, not Mar 3).
 */
export function advanceDueDate(dueDate: string, repeat: RepeatRule): string | null {
  if (repeat === "none") return null;
  const [year, month, day] = dueDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (repeat === "daily") {
    date.setUTCDate(date.getUTCDate() + 1);
  } else if (repeat === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else {
    const targetMonth = date.getUTCMonth() + 1;
    const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
    const monthIndex = ((targetMonth % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(targetYear, monthIndex + 1, 0)).getUTCDate();
    date.setUTCFullYear(targetYear, monthIndex, Math.min(day, lastDay));
  }
  return date.toISOString().slice(0, 10);
}
