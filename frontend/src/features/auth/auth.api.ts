import { apiFetch } from "../../lib/api-client.ts";

export type Role = "teacher" | "student" | "admin";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: "teacher" | "student";
}

interface AuthData {
  user: AuthUser;
  role: Role;
}

/** API-01 */
export async function register(payload: RegisterPayload): Promise<AuthUser> {
  const data = await apiFetch<AuthData>("/auth/register", { method: "POST", body: payload });
  return data!.user;
}

/** API-02 */
export async function login(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<AuthData>("/auth/login", { method: "POST", body: { email, password } });
  return data!.user;
}

/** API-03 */
export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" });
}
