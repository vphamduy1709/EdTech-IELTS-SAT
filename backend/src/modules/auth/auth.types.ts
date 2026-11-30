export type Role = "teacher" | "student" | "admin";

/** Người dùng đã xác thực, gắn vào req.user bởi middleware authenticate. */
export interface AuthUser {
  id: string;
  orgId: string;
  role: Role;
  sessionId: string;
}
