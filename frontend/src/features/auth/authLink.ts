import type { Role } from "./auth.api.ts";

/**
 * Link giữa trang chủ, đăng nhập và đăng ký. Giữ nguyên query đang có, vì `?reauth=1&next=...`
 * của phòng thi (T-028) phải còn khi người dùng đổi tab hoặc đóng rồi mở lại hộp thoại.
 * `role` chọn sẵn vai trò ở form đăng ký.
 */
// AC: AC3-US-AUTH-04, AC4-US-AUTH-04
export function authLink(pathname: "/" | "/login" | "/register", search: string, role?: Role) {
  const params = new URLSearchParams(search);
  params.delete("role");
  if (role) params.set("role", role);
  return { pathname, search: params.toString() };
}
