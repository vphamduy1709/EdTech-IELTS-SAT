import type { Role } from "./auth.api.ts";

/** Trang chủ theo vai trò (BR-AUTH-02). Admin chưa có trang riêng trong MVP. */
export function roleHome(role: Role): string {
  return role === "teacher" ? "/teacher" : "/student";
}
