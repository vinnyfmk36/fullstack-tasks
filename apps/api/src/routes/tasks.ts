import { Router, type Request, type Response } from "express";
import type { AuthedRequest } from "../auth.js";
import type { TaskStore } from "../store.js";
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  isPriority,
  isStatus,
  type TaskInput,
} from "../types.js";

function parseId(req: Request): number | null {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function checkLengths(
  title: string | undefined,
  description: string | null | undefined,
): string | null {
  if (title !== undefined && title.length > TITLE_MAX_LENGTH) {
    return `title must be ${TITLE_MAX_LENGTH} characters or fewer.`;
  }
  if (description !== undefined && description !== null && description.length > DESCRIPTION_MAX_LENGTH) {
    return `description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

function parseInput(body: unknown): { input?: TaskInput; error?: string } {
  if (typeof body !== "object" || body === null) return { error: "Request body must be a JSON object." };
  const b = body as Record<string, unknown>;
  if (typeof b.title !== "string" || b.title.trim() === "") {
    return { error: "title is required." };
  }
  const lengthError = checkLengths(b.title.trim(), b.description as string | null | undefined);
  if (lengthError) return { error: lengthError };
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
  const lengthError = checkLengths(input.title, input.description);
  if (lengthError) return { error: lengthError };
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

  // Every route here runs behind requireAuth (see app.ts), so req.userId is set.
  const userId = (req: Request): number => (req as AuthedRequest).userId;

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
    const tasks = await store.list(userId(req), { status, priority, q });
    res.json(tasks);
  });

  router.get("/:id", async (req: Request, res: Response) => {
    const id = parseId(req);
    if (id === null) {
      res.status(400).json({ error: "id must be a positive number." });
      return;
    }
    const task = await store.get(userId(req), id);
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
    const task = await store.create(userId(req), input);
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
    const task = await store.update(userId(req), id, input);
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
    const removed = await store.remove(userId(req), id);
    if (!removed) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.status(204).send();
  });

  return router;
}
