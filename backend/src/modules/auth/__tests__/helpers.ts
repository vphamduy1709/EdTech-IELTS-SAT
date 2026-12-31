import { beforeEach } from "vitest";
import { resetDb } from "../../../test/db.js";

export const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
export const LOGIN = "/api/v1/auth/login";

export function sessionCookie(setCookie: unknown): string | undefined {
  const list = setCookie as string[] | undefined;
  return list?.find((c) => c.startsWith("session="));
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupAuthTest() {
  beforeEach(async () => {
    await resetDb();
  });
}
