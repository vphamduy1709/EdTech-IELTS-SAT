import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { setUnauthorizedHandler } from "../../lib/api-client.ts";
import { type AuthUser, logout as logoutApi } from "./auth.api.ts";
import { AuthContext } from "./auth-context.ts";

const STORAGE_KEY = "edtech.auth.user";

// Chỉ lưu thông tin hiển thị, không lưu token (cookie HttpOnly do server giữ).
// Role ở đây chỉ dùng để điều hướng; server vẫn quyết định quyền truy cập (BR-AUTH-07).
function readStoredUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.fullName === "string" &&
      typeof parsed.email === "string" &&
      (parsed.role === "TEACHER" || parsed.role === "STUDENT") &&
      typeof parsed.organizationId === "string" &&
      typeof parsed.timezone === "string"
    ) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    return null;
  }
}

// AC: AC1-US-AUTH-02, AC3-US-AUTH-02
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());

  const setSession = useCallback((next: AuthUser) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setUser(next);
  }, []);

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      // Dù gọi API lỗi, phía giao diện vẫn xóa phiên (FR-AUTH-02).
      clearSession();
    }
  }, [clearSession]);

  // Mọi API trả 401 sẽ đưa người dùng về trang đăng nhập.
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const value = useMemo(() => ({ user, setSession, signOut }), [user, setSession, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
