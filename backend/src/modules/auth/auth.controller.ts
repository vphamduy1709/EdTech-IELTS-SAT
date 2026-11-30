import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/http/error-handler.js";
import { SESSION_COOKIE, sessionCookieOptions } from "./session.js";
import { login, register, revokeSession } from "./auth.service.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

export const registerHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await register(req.body as RegisterInput, req.get("user-agent"));
  res.cookie(SESSION_COOKIE, result.token, sessionCookieOptions());
  res.status(201).json({ data: { user: result.user, role: result.user.role } });
});

export const loginHandler = asyncHandler(async (req: Request, res: Response) => {
  const result = await login(req.body as LoginInput, req.get("user-agent"));
  res.cookie(SESSION_COOKIE, result.token, sessionCookieOptions());
  res.status(200).json({ data: { user: result.user, role: result.user.role } });
});

export const logoutHandler = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await revokeSession(req.user.sessionId);
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.status(204).end();
});
