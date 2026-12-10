/** Vai trò lưu trong org_members.role (database-design.md §4). */
export type Role = "teacher" | "student" | "admin";

/** Vai trò trên wire: UPPER_SNAKE_CASE, chỉ TEACHER/STUDENT (API contract v1.1 §2, UserSummary.role). */
export type ApiRole = "TEACHER" | "STUDENT";

/** Người dùng đã xác thực, gắn vào req.user bởi middleware authenticate. */
export interface AuthUser {
  id: string;
  orgId: string;
  role: Role;
  sessionId: string;
  /** auth_sessions.expires_at, để API-28 yêu cầu đăng nhập lại khi phiên không đủ thời gian làm bài (BR-AUTH-05). */
  sessionExpiresAt: Date;
}

export function toApiRole(role: string): ApiRole | null {
  if (role === "teacher") return "TEACHER";
  if (role === "student") return "STUDENT";
  return null;
}

export function fromApiRole(role: ApiRole): Role {
  return role === "TEACHER" ? "teacher" : "student";
}
