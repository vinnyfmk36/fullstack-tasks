import bcrypt from "bcryptjs";
import { Router, type Request, type Response } from "express";
import { signToken } from "../auth.js";
import { toPublicUser } from "../types.js";
import type { UserStore } from "../users.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function parseCredentials(body: unknown): { email?: string; password?: string; error?: string } {
  if (typeof body !== "object" || body === null) {
    return { error: "Request body must be a JSON object." };
  }
  const b = body as Record<string, unknown>;
  if (typeof b.email !== "string" || !EMAIL_RE.test(b.email.trim())) {
    return { error: "email must be a valid email address." };
  }
  if (typeof b.password !== "string" || b.password.length < MIN_PASSWORD_LENGTH) {
    return { error: "password must be at least 8 characters." };
  }
  return { email: b.email.trim().toLowerCase(), password: b.password };
}

export function authRouter(userStore: UserStore, jwtSecret: string): Router {
  const router = Router();

  router.post("/register", async (req: Request, res: Response) => {
    const { email, password, error } = parseCredentials(req.body);
    if (error || !email || !password) {
      res.status(400).json({ error });
      return;
    }
    const existing = await userStore.findByEmail(email);
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    // bcrypt, 10 rounds. Only the hash is stored, never the password.
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await userStore.create(email, passwordHash);
    res.status(201).json({ token: signToken(user.id, user.email, jwtSecret), user: toPublicUser(user) });
  });

  router.post("/login", async (req: Request, res: Response) => {
    const { email, password, error } = parseCredentials(req.body);
    if (error || !email || !password) {
      res.status(400).json({ error });
      return;
    }
    const user = await userStore.findByEmail(email);
    // Same message either way, so nobody can probe which emails exist.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: "Email or password is incorrect." });
      return;
    }
    res.json({ token: signToken(user.id, user.email, jwtSecret), user: toPublicUser(user) });
  });

  return router;
}
