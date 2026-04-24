export type Role = "admin" | "attendee";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  capacity: number;
}

export interface EventRegistration {
  eventId: string;
  userId: string;
  registeredAt: string;
}
