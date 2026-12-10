import type { Task, TaskStatus } from "../types";
import { PRIORITY_LABELS, STATUS_LABELS } from "../types";

interface TaskListProps {
  tasks: Task[];
  onToggleDone: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
}

export function TaskList({ tasks, onToggleDone, onStatusChange, onDelete }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 20 20" fill="none">
            <path
              d="M4 10.5l4 4 8-9"
              stroke="#e34432"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <p className="empty-state">No tasks yet. Add your first task above.</p>
      </div>
    );
  }
  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task.id} className={`task-card priority-${task.priority}`}>
          <label className="task-title">
            <input
              type="checkbox"
              className={`task-checkbox checkbox-${task.priority}`}
              checked={task.status === "done"}
              onChange={() => onToggleDone(task)}
            />{" "}
            <strong className={task.status === "done" ? "done" : undefined}>{task.title}</strong>
          </label>
          <div className="task-meta">
            <span className={`pill pill-${task.priority}`}>{PRIORITY_LABELS[task.priority]} priority</span>
            <select
              aria-label={`Status for ${task.title}`}
              value={task.status}
              onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
            >
              {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-danger" onClick={() => onDelete(task)}>
              Delete
            </button>
          </div>
          {task.description ? <p className="task-description">{task.description}</p> : null}
        </li>
      ))}
    </ul>
  );
}
