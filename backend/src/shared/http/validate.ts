import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { type ErrorDetail, errors } from "./errors.js";

/** Chuyển issue của zod thành ErrorDetail { path (JSON Pointer), code, message } (API contract v1.1 §3). */
export function toDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => {
    const segments: PropertyKey[] = [...issue.path];
    // Với unrecognized_keys, zod đặt tên field lạ trong issue.keys.
    if (issue.code === "unrecognized_keys") {
      segments.push(...issue.keys);
    }
    const path = "/" + segments.map((s) => String(s)).join("/");
    return {
      path: segments.length === 0 ? "/" : path,
      code: issue.code.toUpperCase(),
      message: issue.message,
    };
  });
}

/**
 * Validate req.body bằng schema zod (strict). Lỗi trả 422.
 * `codeFor` cho phép endpoint dùng mã lỗi riêng mà contract liệt kê (ví dụ INVALID_SESSION_TIME).
 */
export function validateBody<T extends z.ZodType>(
  schema: T,
  codeFor?: (details: ErrorDetail[]) => string | undefined,
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = toDetails(parsed.error);
      next(errors.validation(details, codeFor?.(details) ?? "VALIDATION_ERROR"));
      return;
    }
    req.body = parsed.data;
    next();
  };
}
