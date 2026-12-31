import type { Role } from "./auth.api.ts";

/** Trang chủ theo vai trò (BR-AUTH-02). */
export function roleHome(role: Role): string {
  return role === "TEACHER" ? "/teacher" : "/student";
}

/**
 * Trang cần quay lại sau khi đăng nhập (ví dụ phòng thi khi hết phiên giữa giờ, T-028).
 * Chỉ nhận đường dẫn nội bộ thuộc khu vực của vai trò vừa đăng nhập để tránh chuyển hướng mở.
 */
// AC: AC4-US-AUTH-04
export function safeNextPath(next: string | null, home: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return home;
  return next === home || next.startsWith(`${home}/`) ? next : home;
}
