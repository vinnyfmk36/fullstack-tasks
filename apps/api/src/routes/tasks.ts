import { Router, type Request, type Response } from "express";
import type { TaskStore } from "../store.js";
import { isPriority, isStatus, type TaskInput } from "../types.js";

function parseId(req: Request): number | null {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function parseInput(body: unknown): { input?: TaskInput; error?: string } {
  if (typeof body !== "object" || body === null) return { error: "Request body must be a JSON object." };
  const b = body as Record<string, unknown>;
  if (typeof b.title !== "string" || b.title.trim() === "") {
    return { error: "title is required." };
  }
  if (b.status !== undefined && !isStatus(b.status)) {
    return { error: "status must be todo, in_progress or done." };
  }
  if (b.priority !== undefined && !isPriority(b.priority)) {
    return { error: "priority must be low, medium or high." };
  }
  if (b.description !== undefined && b.description !== null && typeof b.description !== "string") {
    return { error: "description must be a string." };
  }
  return {
    input: {
      title: b.title.trim(),
      description: (b.description as string | null) ?? null,
      status: b.status as TaskInput["status"],
      priority: b.priority as TaskInput["priority"],
    },
  };
}

function parsePatch(body: unknown): { input?: Partial<TaskInput>; error?: string } {
  if (typeof body !== "object" || body === null) return { error: "Request body must be a JSON object." };
  const b = body as Record<string, unknown>;
  const input: Partial<TaskInput> = {};
  if (b.title !== undefined) {
    if (typeof b.title !== "string" || b.title.trim() === "") return { error: "title must not be empty." };
    input.title = b.title.trim();
  }
  if (b.description !== undefined) {
    if (b.description !== null && typeof b.description !== "string") {
      return { error: "description must be a string." };
    }
    input.description = b.description as string | null;
  }
  if (b.status !== undefined) {
    if (!isStatus(b.status)) return { error: "status must be todo, in_progress or done." };
    input.status = b.status;
  }
  if (b.priority !== undefined) {
    if (!isPriority(b.priority)) return { error: "priority must be low, medium or high." };
    input.priority = b.priority;
  }
  return { input };
}

export function tasksRouter(store: TaskStore): Router {
  const router = Router();

  router.get("/", async (req: Request, res: Response) => {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const priority = typeof req.query.priority === "string" ? req.query.priority : undefined;
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    if (status !== undefined && !isStatus(status)) {
      res.status(400).json({ error: "status must be todo, in_progress or done." });
      return;
    }
    if (priority !== undefined && !isPriority(priority)) {
      res.status(400).json({ error: "priority must be low, medium or high." });
      return;
    }
    const tasks = await store.list({ status, priority, q });
    res.json(tasks);
  });

  router.get("/:id", async (req: Request, res: Response) => {
    const id = parseId(req);
    if (id === null) {
      res.status(400).json({ error: "id must be a positive number." });
      return;
    }
    const task = await store.get(id);
    if (!task) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.json(task);
  });

  router.post("/", async (req: Request, res: Response) => {
    const { input, error } = parseInput(req.body);
    if (error || !input) {
      res.status(400).json({ error });
      return;
    }
    const task = await store.create(input);
    res.status(201).json(task);
  });

  router.patch("/:id", async (req: Request, res: Response) => {
    const id = parseId(req);
    if (id === null) {
      res.status(400).json({ error: "id must be a positive number." });
      return;
    }
    const { input, error } = parsePatch(req.body);
    if (error || !input) {
      res.status(400).json({ error });
      return;
    }
    const task = await store.update(id, input);
    if (!task) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.json(task);
  });

  router.delete("/:id", async (req: Request, res: Response) => {
    const id = parseId(req);
    if (id === null) {
      res.status(400).json({ error: "id must be a positive number." });
      return;
    }
    const removed = await store.remove(id);
    if (!removed) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.status(204).send();
  });

  return router;
}
