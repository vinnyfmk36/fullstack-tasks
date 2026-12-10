import { formatDueDate, todayString } from "../dueDates";
import type { Task } from "../types";
import { PRIORITY_LABELS } from "../types";
import { DeleteButton } from "./DeleteButton";

interface CompletedViewProps {
  /** Done tasks, already filtered to the Completed view. */
  tasks: Task[];
  onToggleDone: (task: Task) => void;
  onDelete: (task: Task) => void;
}

/** Heading for a completion-day group: Today, Yesterday, or "Dec 8". */
function groupHeading(date: string, today: string): string {
  if (date === today) return "Today";
  const [y, m, d] = today.split("-").map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  if (date === yesterday) return "Yesterday";
  return formatDueDate(date);
}

/**
 * History view: done tasks grouped by the day they were completed, newest
 * day first. A finished task can be uncompleted from here, or deleted.
 * Tasks without a completion time (finished before completedAt existed)
 * sit under "Earlier".
 */
export function CompletedView({ tasks, onToggleDone, onDelete }: CompletedViewProps) {
  const today = todayString();
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = task.completedAt ? task.completedAt.slice(0, 10) : "earlier";
    const list = groups.get(key) ?? [];
    list.push(task);
    groups.set(key, list);
  }
  const keys = [...groups.keys()].sort((a, b) => {
    if (a === "earlier") return 1;
    if (b === "earlier") return -1;
    return b.localeCompare(a);
  });

  return (
    <div className="completed-view">
      {keys.map((key) => (
        <section key={key} aria-label={`Completed ${key === "earlier" ? "earlier" : groupHeading(key, today)}`}>
          <h3 className="completed-group-heading">
            {key === "earlier" ? "Earlier" : groupHeading(key, today)}
          </h3>
          <ul className="task-list">
            {(groups.get(key) ?? []).map((task) => (
              <li key={task.id} className={`task-card priority-${task.priority}`}>
                <label className="task-title">
                  <input
                    type="checkbox"
                    className={`task-checkbox checkbox-${task.priority}`}
                    checked
                    onChange={() => onToggleDone(task)}
                    aria-label={`Mark "${task.title}" as not done`}
                  />{" "}
                  <strong className="done">{task.title}</strong>
                </label>
                <div className="task-meta">
                  <span className={`pill pill-${task.priority}`}>{PRIORITY_LABELS[task.priority]} priority</span>
                  {task.completedAt ? (
                    <span className="due-label">Completed {formatDueDate(task.completedAt.slice(0, 10))}</span>
                  ) : null}
                  <DeleteButton label={task.title} onDelete={() => onDelete(task)} />
                </div>
                {task.description ? <p className="task-description">{task.description}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
