import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.ts";
import { type Role } from "../features/auth/auth.api.ts";
import { roleHome } from "../features/auth/roleHome.ts";

interface ProtectedRouteProps {
  roles: Role[];
  children: ReactNode;
}

/**
 * Chặn trang nội bộ: chưa đăng nhập về /login; sai vai trò về trang chủ của vai trò hiện tại.
 * Đây chỉ là điều hướng ở giao diện. Quyền thật được kiểm tra ở server (FR-AUTH-03).
 */
// AC: AC1-US-AUTH-02
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to={roleHome(user.role)} replace />;
  }
  return <>{children}</>;
}
