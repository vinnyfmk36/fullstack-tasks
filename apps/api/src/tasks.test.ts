import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { MemoryTaskStore } from "./store.js";
import { MemoryUserStore } from "./users.js";

const TEST_SECRET = "test-secret";

/** A fresh app with its own stores, plus a registered user and her token. */
async function authedApp(email = "ana@example.com") {
  const app = createApp(new MemoryTaskStore(), new MemoryUserStore(), TEST_SECRET);
  const registered = await request(app)
    .post("/api/auth/register")
    .send({ email, password: "password123" });
  expect(registered.status).toBe(201);
  return { app, token: registered.body.token as string, email };
}

function auth(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

describe("fullstack-tasks API", () => {
  it("answers the health check", async () => {
    const app = createApp(new MemoryTaskStore(), new MemoryUserStore(), TEST_SECRET);
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("rejects tasks requests without a token", async () => {
    const app = createApp(new MemoryTaskStore(), new MemoryUserStore(), TEST_SECRET);
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Please log in.");
  });

  it("rejects a bad token", async () => {
    const app = createApp(new MemoryTaskStore(), new MemoryUserStore(), TEST_SECRET);
    const res = await request(app).get("/api/tasks").set(auth("not-a-real-token"));
    expect(res.status).toBe(401);
  });

  it("creates a task and lists it", async () => {
    const { app, token } = await authedApp();

    const created = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Learn React", priority: "high" });
    expect(created.status).toBe(201);
    expect(created.body.title).toBe("Learn React");
    expect(created.body.status).toBe("todo");
    expect(created.body.priority).toBe("high");
    expect(typeof created.body.id).toBe("number");

    const listed = await request(app).get("/api/tasks").set(auth(token));
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].title).toBe("Learn React");
  });

  it("marks a task as done and filters by status", async () => {
    const { app, token } = await authedApp();
    const created = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Ship v1" });
    const id = created.body.id as number;

    const updated = await request(app)
      .patch(`/api/tasks/${id}`)
      .set(auth(token))
      .send({ status: "done" });
    expect(updated.status).toBe(200);
    expect(updated.body.status).toBe("done");

    const done = await request(app).get("/api/tasks?status=done").set(auth(token));
    expect(done.body).toHaveLength(1);
    const open = await request(app).get("/api/tasks?status=todo").set(auth(token));
    expect(open.body).toHaveLength(0);
  });

  it("keeps each user's tasks private from other users", async () => {
    const { app, token: tokenA } = await authedApp("ana@example.com");
    const registeredB = await request(app)
      .post("/api/auth/register")
      .send({ email: "bruno@example.com", password: "password123" });
    const tokenB = registeredB.body.token as string;

    const created = await request(app)
      .post("/api/tasks")
      .set(auth(tokenA))
      .send({ title: "Ana's task" });
    const id = created.body.id as number;

    const listedB = await request(app).get("/api/tasks").set(auth(tokenB));
    expect(listedB.status).toBe(200);
    expect(listedB.body).toHaveLength(0);

    // From Bruno's side the task does not exist at all.
    expect((await request(app).get(`/api/tasks/${id}`).set(auth(tokenB))).status).toBe(404);
    expect(
      (await request(app).patch(`/api/tasks/${id}`).set(auth(tokenB)).send({ status: "done" })).status,
    ).toBe(404);
    expect((await request(app).delete(`/api/tasks/${id}`).set(auth(tokenB))).status).toBe(404);

    // Ana still sees it.
    const listedA = await request(app).get("/api/tasks").set(auth(tokenA));
    expect(listedA.body).toHaveLength(1);
  });

  it("rejects a task without a title", async () => {
    const { app, token } = await authedApp();
    const res = await request(app).post("/api/tasks").set(auth(token)).send({ title: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("title is required.");
  });

  it("rejects a title over 200 characters and a description over 2000", async () => {
    const { app, token } = await authedApp();
    const longTitle = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "x".repeat(201) });
    expect(longTitle.status).toBe(400);
    expect(longTitle.body.error).toBe("title must be 200 characters or fewer.");

    const longDescription = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Ok title", description: "y".repeat(2001) });
    expect(longDescription.status).toBe(400);
    expect(longDescription.body.error).toBe("description must be 2000 characters or fewer.");

    const patched = await request(app)
      .post("/api/tasks")
      .set(auth(token))
      .send({ title: "Short" });
    const tooLong = await request(app)
      .patch(`/api/tasks/${patched.body.id as number}`)
      .set(auth(token))
      .send({ title: "z".repeat(201) });
    expect(tooLong.status).toBe(400);
  });

  it("returns 404 for a task that does not exist", async () => {
    const { app, token } = await authedApp();
    const res = await request(app).get("/api/tasks/999").set(auth(token));
    expect(res.status).toBe(404);
  });
});
