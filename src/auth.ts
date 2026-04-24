import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import type { Role } from "./types.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-me";

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export const hashPassword = (password: string): string =>
  createHash("sha256").update(password).digest("hex");

export const createAccessToken = (payload: AccessTokenPayload): string =>
  jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, JWT_SECRET) as AccessTokenPayload;
