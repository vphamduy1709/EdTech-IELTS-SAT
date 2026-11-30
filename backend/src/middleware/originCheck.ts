import type { NextFunction, Request, Response } from "express";
import { errors } from "../shared/http/errors.js";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Với mutation, Origin phải khớp chính xác CORS_ORIGIN (overall-design.md §3.1).
 * Giảm rủi ro CSRF kết hợp với cookie SameSite=Lax.
 */
export function originCheck(req: Request, _res: Response, next: NextFunction) {
  if (!MUTATION_METHODS.has(req.method)) {
    next();
    return;
  }
  const allowed = process.env.CORS_ORIGIN ?? "http://localhost:5173";
  if (req.get("origin") !== allowed) {
    next(errors.originForbidden());
    return;
  }
  next();
}
