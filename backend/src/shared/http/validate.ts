import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { type ErrorDetail, errors } from "./errors.js";

/** Chuyển issue của zod thành JSON Pointer (overall-design.md §3.1). */
export function toDetails(error: z.ZodError): ErrorDetail[] {
  return error.issues.map((issue) => {
    const segments: PropertyKey[] = [...issue.path];
    // Với unrecognized_keys, zod đặt tên field lạ trong issue.keys.
    if (issue.code === "unrecognized_keys") {
      segments.push(...issue.keys);
    }
    const pointer = "/" + segments.map((s) => String(s)).join("/");
    return { pointer: segments.length === 0 ? "/" : pointer, message: issue.message };
  });
}

/** Validate req.body bằng schema zod (strict). Lỗi trả 422 với details. */
export function validateBody<T extends z.ZodType>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(errors.validation(toDetails(parsed.error)));
      return;
    }
    req.body = parsed.data;
    next();
  };
}
