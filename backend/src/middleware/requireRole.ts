import type { NextFunction, Request, Response } from "express";
import { errors } from "../shared/http/errors.js";
import type { Role } from "../modules/auth/auth.types.js";

/**
 * Chặn yêu cầu nếu vai trò không nằm trong danh sách (FR-AUTH-03).
 * Phải đặt sau authenticate. Không có user → 401; sai vai trò → 403.
 */
// AC: AC1-US-AUTH-03
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(errors.unauthenticated());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(errors.forbidden());
      return;
    }
    next();
  };
}
