import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { MemoryTaskStore } from "./store.js";

describe("fullstack-tasks API", () => {
  it("answers the health check", async () => {
    const app = createApp(new MemoryTaskStore());
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("creates a task and lists it", async () => {
    const app = createApp(new MemoryTaskStore());

    const created = await request(app)
      .post("/api/tasks")
      .send({ title: "Learn React", priority: "high" });
    expect(created.status).toBe(201);
    expect(created.body.title).toBe("Learn React");
    expect(created.body.status).toBe("todo");
    expect(created.body.priority).toBe("high");
    expect(typeof created.body.id).toBe("number");

    const listed = await request(app).get("/api/tasks");
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].title).toBe("Learn React");
  });

  it("marks a task as done and filters by status", async () => {
    const app = createApp(new MemoryTaskStore());
    const created = await request(app).post("/api/tasks").send({ title: "Ship v1" });
    const id = created.body.id as number;

    const updated = await request(app).patch(`/api/tasks/${id}`).send({ status: "done" });
    expect(updated.status).toBe(200);
    expect(updated.body.status).toBe("done");

    const done = await request(app).get("/api/tasks?status=done");
    expect(done.body).toHaveLength(1);
    const open = await request(app).get("/api/tasks?status=todo");
    expect(open.body).toHaveLength(0);
  });

  it("rejects a task without a title", async () => {
    const app = createApp(new MemoryTaskStore());
    const res = await request(app).post("/api/tasks").send({ title: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("title is required.");
  });

  it("returns 404 for a task that does not exist", async () => {
    const app = createApp(new MemoryTaskStore());
    const res = await request(app).get("/api/tasks/999");
    expect(res.status).toBe(404);
  });
});
