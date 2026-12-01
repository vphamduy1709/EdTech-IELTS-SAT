import { apiFetch } from "../../lib/api-client.ts";

/** Vai trò trên wire theo API contract v1.1 (UserSummary.role). */
export type Role = "TEACHER" | "STUDENT";

/** UserSummary (API contract v1.1 §6). */
export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  organizationId: string;
  timezone: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

/** AuthResult: thông tin hiển thị và mốc hết hạn phiên; token nằm trong cookie HttpOnly. */
interface AuthResult {
  user: AuthUser;
  expiresAt: string;
}

/** API-01 */
export async function register(payload: RegisterPayload): Promise<AuthUser> {
  const data = await apiFetch<AuthResult>("/auth/register", { method: "POST", body: payload });
  return data!.user;
}

/** API-02 */
export async function login(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<AuthResult>("/auth/login", { method: "POST", body: { email, password } });
  return data!.user;
}

/** API-03 */
export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" });
}
