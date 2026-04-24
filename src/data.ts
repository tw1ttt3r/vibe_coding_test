import { createHash } from "node:crypto";
import type { Event, EventRegistration, User } from "./types.js";

export const users: User[] = [
  {
    id: crypto.randomUUID(),
    name: "Admin",
    email: "admin@example.com",
    passwordHash: createHash("sha256").update("admin123").digest("hex"),
    role: "admin"
  }
];

export const events: Event[] = [
  {
    id: crypto.randomUUID(),
    title: "TypeScript Summit",
    description: "Conferencia de backend con TypeScript",
    date: "2026-07-10T14:00:00.000Z",
    location: "CDMX",
    capacity: 100
  },
  {
    id: crypto.randomUUID(),
    title: "Node.js Meetup",
    description: "Encuentro de comunidad Node.js",
    date: "2026-08-01T18:00:00.000Z",
    location: "Bogotá",
    capacity: 60
  }
];

export const registrations: EventRegistration[] = [];
