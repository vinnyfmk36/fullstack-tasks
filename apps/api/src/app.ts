import cors from "cors";
import express, { type Express } from "express";
import { createStore, type TaskStore } from "./store.js";
import { tasksRouter } from "./routes/tasks.js";

export function createApp(store: TaskStore = createStore()): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/api/tasks", tasksRouter(store));
  return app;
}
