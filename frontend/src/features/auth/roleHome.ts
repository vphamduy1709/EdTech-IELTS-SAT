import type { Role } from "./auth.api.ts";

/** Trang chủ theo vai trò (BR-AUTH-02). */
export function roleHome(role: Role): string {
  return role === "TEACHER" ? "/teacher" : "/student";
}
