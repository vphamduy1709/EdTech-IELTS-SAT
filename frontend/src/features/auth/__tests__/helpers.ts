import { afterEach, beforeEach, vi } from "vitest";
import { setUnauthorizedHandler } from "../../../lib/api-client.ts";

export const STORAGE_KEY = "edtech.auth.user";
export const student = { id: "u1", fullName: "Học sinh A", email: "a@demo.com", role: "STUDENT", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };
export const EXPIRES = "2026-12-02T10:00:00Z";

export function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function go(path: string) {
  window.history.pushState({}, "", path);
}

export function fetchMock() {
  return vi.mocked(globalThis.fetch);
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupAuthPageTest() {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async (path: string) => path === "/api/v1/auth/logout"
      ? new Response(null, { status: 204 })
      : json(200, { data: [], pagination: { page: 1, pageSize: 10, total: 0 } })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setUnauthorizedHandler(null);
  });
}
