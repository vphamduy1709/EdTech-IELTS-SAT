import type { Request } from "express";
import type { AuthUser } from "../../modules/auth/auth.types.js";
import { errors } from "./errors.js";
import { paginationQuery } from "./pagination.js";
import { isUuid } from "./uuid.js";

/** Lấy id từ path; sai định dạng UUID được coi như không tìm thấy (404). */
export function uuidParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== "string" || !isUuid(value)) throw errors.notFound();
  return value;
}

export function currentUser(req: Request): AuthUser {
  if (!req.user) throw errors.unauthenticated();
  return req.user;
}

export function parsePage(req: Request) {
  const parsed = paginationQuery.safeParse(req.query);
  if (!parsed.success) {
    throw errors.validation([{ path: "/query", code: "INVALID_QUERY", message: "Tham số phân trang không hợp lệ." }]);
  }
  return parsed.data;
}
