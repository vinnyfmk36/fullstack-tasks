import { useState, type FormEvent } from "react";
import type { TaskPriority } from "../types";

interface TaskFormProps {
  onCreate: (input: { title: string; description: string; priority: TaskPriority }) => Promise<void>;
}

export function TaskForm({ onCreate }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (title.trim() === "") {
      setError("Please enter a title.");
      return;
    }
    setError("");
    await onCreate({ title: title.trim(), description: description.trim(), priority });
    setTitle("");
    setDescription("");
    setPriority("medium");
  }

  return (
    <form onSubmit={handleSubmit} className="task-form">
      <div className="field">
        <label htmlFor="new-title">Title</label>
        <input
          id="new-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          maxLength={200}
        />
      </div>
      <div className="field">
        <label htmlFor="new-description">Description (optional)</label>
        <input
          id="new-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A little more detail"
          maxLength={2000}
        />
      </div>
      <div className="field">
        <label htmlFor="new-priority">Priority</label>
        <select
          id="new-priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          Add task
        </button>
      </div>
    </form>
  );
}
