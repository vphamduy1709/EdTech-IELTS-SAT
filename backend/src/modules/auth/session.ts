import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions } from "express";

export const SESSION_COOKIE = "sid";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // NFR-SEC-01: 24 giờ

/** Opaque token ngẫu nhiên; chỉ gửi cho client, không lưu thô trong DB. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** DB chỉ lưu SHA-256 của token (database-design.md §4). */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS,
  };
}
