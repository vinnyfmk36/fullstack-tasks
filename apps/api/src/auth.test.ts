import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { MemoryTaskStore } from "./store.js";
import { MemoryUserStore } from "./users.js";

const TEST_SECRET = "test-secret";

function freshApp() {
  return createApp(new MemoryTaskStore(), new MemoryUserStore(), TEST_SECRET);
}

describe("auth", () => {
  it("registers a user and returns a token, without the password hash", async () => {
    const app = freshApp();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "password123" });
    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user).toEqual({ id: 1, email: "ana@example.com" });
    expect(res.body.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  it("rejects a duplicate email", async () => {
    const app = freshApp();
    await request(app).post("/api/auth/register").send({ email: "ana@example.com", password: "password123" });
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it("rejects a bad email and a short password", async () => {
    const app = freshApp();
    const badEmail = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "password123" });
    expect(badEmail.status).toBe(400);
    const shortPassword = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "short" });
    expect(shortPassword.status).toBe(400);
  });

  it("logs in with the right password and rejects the wrong one", async () => {
    const app = freshApp();
    await request(app).post("/api/auth/register").send({ email: "ana@example.com", password: "password123" });

    const ok = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "password123" });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe("string");

    // The token works for tasks.
    const tasks = await request(app)
      .get("/api/tasks")
      .set({ Authorization: `Bearer ${ok.body.token as string}` });
    expect(tasks.status).toBe(200);

    const wrong = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "wrong-password" });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe("Email or password is incorrect.");

    // Same message for an email that does not exist.
    const unknown = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "password123" });
    expect(unknown.status).toBe(401);
    expect(unknown.body.error).toBe("Email or password is incorrect.");
  });
});
