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
    return <p>No tasks yet. Add your first task above.</p>;
  }
  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id} style={{ marginBottom: "1rem" }}>
          <label>
            <input
              type="checkbox"
              checked={task.status === "done"}
              onChange={() => onToggleDone(task)}
            />{" "}
            <strong style={task.status === "done" ? { textDecoration: "line-through" } : undefined}>
              {task.title}
            </strong>
          </label>
          <div>
            <span>{PRIORITY_LABELS[task.priority]} priority</span>{" "}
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
            </select>{" "}
            <button type="button" onClick={() => onDelete(task)}>
              Delete
            </button>
          </div>
          {task.description ? <p>{task.description}</p> : null}
        </li>
      ))}
    </ul>
  );
}
