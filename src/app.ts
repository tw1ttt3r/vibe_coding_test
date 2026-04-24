import express, { type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { createAccessToken, hashPassword, verifyAccessToken } from "./auth.js";
import { events, registrations, users } from "./data.js";
import type { Role, User } from "./types.js";

interface AuthedRequest extends Request {
  auth?: { userId: string; role: Role };
}

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["admin", "attendee"]).optional().default("attendee")
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const app = express();
app.use(express.json());

const sanitizeUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role
});

const authMiddleware = (req: AuthedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.header("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ message: "Token requerido" });
    return;
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const payload = verifyAccessToken(token);
    req.auth = { userId: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ message: "Token inválido o expirado" });
  }
};

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "events-api" });
});

app.post("/auth/register", (req, res) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ message: "Payload inválido", issues: parsed.error.issues });
    return;
  }

  const { name, email, password, role } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  if (users.some((user) => user.email === normalizedEmail)) {
    res.status(409).json({ message: "El email ya existe" });
    return;
  }

  const newUser: User = {
    id: crypto.randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role
  };

  users.push(newUser);

  const token = createAccessToken({ sub: newUser.id, role: newUser.role });
  res.status(201).json({ user: sanitizeUser(newUser), token });
});

app.post("/auth/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ message: "Payload inválido", issues: parsed.error.issues });
    return;
  }

  const { email, password } = parsed.data;
  const user = users.find((entry) => entry.email === email.toLowerCase());

  if (!user || user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ message: "Credenciales inválidas" });
    return;
  }

  const token = createAccessToken({ sub: user.id, role: user.role });
  res.json({ token, user: sanitizeUser(user) });
});

app.post("/users", authMiddleware, (req: AuthedRequest, res) => {
  if (req.auth?.role !== "admin") {
    res.status(403).json({ message: "Solo administradores pueden crear usuarios" });
    return;
  }

  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ message: "Payload inválido", issues: parsed.error.issues });
    return;
  }

  const { name, email, password, role } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  if (users.some((user) => user.email === normalizedEmail)) {
    res.status(409).json({ message: "El email ya existe" });
    return;
  }

  const newUser: User = {
    id: crypto.randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role
  };

  users.push(newUser);
  res.status(201).json({ user: sanitizeUser(newUser) });
});

app.get("/events", authMiddleware, (_req, res) => {
  res.json({ data: events });
});

app.get("/events/:eventId/attendees", authMiddleware, (req, res) => {
  const event = events.find((entry) => entry.id === req.params.eventId);

  if (!event) {
    res.status(404).json({ message: "Evento no encontrado" });
    return;
  }

  const attendees = registrations
    .filter((entry) => entry.eventId === event.id)
    .map((entry) => users.find((user) => user.id === entry.userId))
    .filter((user): user is User => Boolean(user))
    .map(sanitizeUser);

  res.json({ event, attendees, total: attendees.length });
});

app.post("/events/:eventId/register", authMiddleware, (req: AuthedRequest, res) => {
  const event = events.find((entry) => entry.id === req.params.eventId);

  if (!event) {
    res.status(404).json({ message: "Evento no encontrado" });
    return;
  }

  const userId = req.auth?.userId;
  if (!userId) {
    res.status(401).json({ message: "No autenticado" });
    return;
  }

  const alreadyRegistered = registrations.some(
    (entry) => entry.eventId === event.id && entry.userId === userId
  );

  if (alreadyRegistered) {
    res.status(409).json({ message: "El usuario ya está registrado en este evento" });
    return;
  }

  const currentCount = registrations.filter((entry) => entry.eventId === event.id).length;
  if (currentCount >= event.capacity) {
    res.status(409).json({ message: "El evento alcanzó su capacidad" });
    return;
  }

  registrations.push({
    eventId: event.id,
    userId,
    registeredAt: new Date().toISOString()
  });

  res.status(201).json({ message: "Registro exitoso", eventId: event.id, userId });
});
