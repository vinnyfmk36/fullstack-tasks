/**
 * Focus timer (Pomodoro) logic, kept pure so it can be tested without
 * waiting for real time. The component in components/FocusTimer.tsx
 * owns the one-second ticking; this module only answers "what happens
 * when a second passes?" and "what does the timer look like?".
 */

export type FocusPresetId = "classic" | "long" | "custom";
export type FocusPhase = "focus" | "break";
export type FocusStatus = "idle" | "running" | "paused" | "done";

export interface FocusPreset {
  id: FocusPresetId;
  label: string;
  focusMinutes: number;
  breakMinutes: number;
}

export const FOCUS_PRESETS: FocusPreset[] = [
  { id: "classic", label: "25 / 5 min", focusMinutes: 25, breakMinutes: 5 },
  { id: "long", label: "50 / 10 min", focusMinutes: 50, breakMinutes: 10 },
];

export const MIN_CUSTOM_MINUTES = 1;
export const MAX_CUSTOM_MINUTES = 120;
export const DEFAULT_CUSTOM_MINUTES = 25;
export const CUSTOM_BREAK_MINUTES = 5;

/** Clamps a custom focus length to 1–120 minutes; garbage becomes 25. */
export function clampCustomMinutes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CUSTOM_MINUTES;
  return Math.min(MAX_CUSTOM_MINUTES, Math.max(MIN_CUSTOM_MINUTES, Math.floor(value)));
}

/** Durations for a preset. A custom session focuses for the custom
 *  length and always takes a 5-minute break. */
export function resolveDurations(
  presetId: FocusPresetId,
  customMinutes: number,
): { focusMinutes: number; breakMinutes: number } {
  if (presetId === "custom") {
    return { focusMinutes: clampCustomMinutes(customMinutes), breakMinutes: CUSTOM_BREAK_MINUTES };
  }
  const preset = FOCUS_PRESETS.find((p) => p.id === presetId) ?? FOCUS_PRESETS[0];
  return { focusMinutes: preset.focusMinutes, breakMinutes: preset.breakMinutes };
}

export interface FocusSessionState {
  taskId: number;
  taskTitle: string;
  phase: FocusPhase;
  status: FocusStatus;
  focusMinutes: number;
  breakMinutes: number;
  /** Seconds left in the current phase. */
  remainingSeconds: number;
  /** Total seconds of the current phase (for the progress ring). */
  totalSeconds: number;
}

export function createFocusSession(
  taskId: number,
  taskTitle: string,
  focusMinutes: number,
  breakMinutes: number,
): FocusSessionState {
  return {
    taskId,
    taskTitle,
    phase: "focus",
    status: "idle",
    focusMinutes,
    breakMinutes,
    remainingSeconds: focusMinutes * 60,
    totalSeconds: focusMinutes * 60,
  };
}

/** "24:59", "5:00", "0:07". */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Fraction of the current phase that has elapsed, 0 to 1. */
export function focusProgress(state: FocusSessionState): number {
  if (state.totalSeconds <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - state.remainingSeconds / state.totalSeconds));
}

/**
 * One second passing. Idle, paused and done sessions do not move.
 * When a focus phase hits zero it becomes a running break; when a
 * break hits zero the session is done.
 */
export function tickFocus(state: FocusSessionState): FocusSessionState {
  if (state.status !== "running") return state;
  const remaining = state.remainingSeconds - 1;
  if (remaining > 0) return { ...state, remainingSeconds: remaining };
  if (state.phase === "focus") {
    return {
      ...state,
      phase: "break",
      remainingSeconds: state.breakMinutes * 60,
      totalSeconds: state.breakMinutes * 60,
    };
  }
  return { ...state, status: "done", remainingSeconds: 0 };
}

export function focusPhaseLabel(state: FocusSessionState): string {
  if (state.status === "done") return "Session complete";
  return state.phase === "focus" ? "Focusing" : "Break";
}

/* ------------------------------------------------------------------ */
/* Completed focus sessions per task, kept in localStorage.           */
/* ------------------------------------------------------------------ */

const FOCUS_COUNTS_KEY = "fullstack-tasks-focus-sessions";
const FOCUS_MUTED_KEY = "fullstack-tasks-focus-muted";

export function readFocusCounts(): Record<number, number> {
  try {
    const raw = localStorage.getItem(FOCUS_COUNTS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    const counts: Record<number, number> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      const id = Number(key);
      if (Number.isInteger(id) && typeof value === "number" && value > 0) {
        counts[id] = Math.floor(value);
      }
    }
    return counts;
  } catch {
    return {};
  }
}

/** Records one finished focus session for a task; returns the new total. */
export function recordFocusSession(taskId: number): number {
  const counts = readFocusCounts();
  const next = (counts[taskId] ?? 0) + 1;
  counts[taskId] = next;
  try {
    localStorage.setItem(FOCUS_COUNTS_KEY, JSON.stringify(counts));
  } catch {
    // Storage full or blocked: the count still applies for this visit.
  }
  return next;
}

export function readFocusMuted(): boolean {
  try {
    return localStorage.getItem(FOCUS_MUTED_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveFocusMuted(muted: boolean): void {
  try {
    localStorage.setItem(FOCUS_MUTED_KEY, muted ? "true" : "false");
  } catch {
    // Storage unavailable: the mute still applies for this visit.
  }
}
