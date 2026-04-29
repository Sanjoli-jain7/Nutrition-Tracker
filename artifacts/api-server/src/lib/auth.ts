import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, type User } from "@workspace/db";
import { logger } from "./logger";

const SECRET = process.env["SESSION_SECRET"] ?? "dev-secret-change-me";
const TOKEN_EXPIRY = "30d";

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(userId: number): string {
  return jwt.sign({ sub: userId }, SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function publicUser(user: User) {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}

export interface AuthedRequest extends Request {
  user?: User;
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.header("authorization") ?? req.header("Authorization");
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid Authorization header" });
    return;
  }
  const token = header.substring("Bearer ".length).trim();
  try {
    const payload = jwt.verify(token, SECRET) as unknown as { sub: number | string };
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, Number(payload.sub)));
    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    logger.warn({ err }, "Token verification failed");
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
