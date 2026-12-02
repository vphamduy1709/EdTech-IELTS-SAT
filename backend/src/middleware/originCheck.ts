import type { NextFunction, Request, Response } from "express";
import { errors } from "../shared/http/errors.js";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Mutation (kể cả Guest) phải có Origin khớp chính xác CORS_ORIGIN; thiếu/null/sai → 403 CSRF_REJECTED
 * (API contract v1.1 §2). Giảm rủi ro CSRF kết hợp với cookie SameSite=Lax.
 */
export function originCheck(req: Request, _res: Response, next: NextFunction) {
  if (!MUTATION_METHODS.has(req.method)) {
    next();
    return;
  }
  const allowed = process.env.CORS_ORIGIN ?? "http://localhost:5173";
  if (req.get("origin") !== allowed) {
    next(errors.csrfRejected());
    return;
  }
  next();
}
