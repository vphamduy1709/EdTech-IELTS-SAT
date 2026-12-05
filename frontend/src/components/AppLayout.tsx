import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.ts";
import { roleHome } from "../features/auth/roleHome.ts";

interface AppLayoutProps {
  title: string;
  children: ReactNode;
}

export function AppLayout({ title, children }: AppLayoutProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 24px",
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <strong>{title}</strong>
        <nav aria-label="Điều hướng chính" style={{ display: "flex", gap: 20 }}>
          <Link to={user ? `${roleHome(user.role)}/classes` : "/"}>Lớp học</Link>
          {user?.role === "TEACHER" && <Link to="/teacher/exams">Đề thi</Link>}
          {user && (
            <Link to={`${roleHome(user.role)}/assignments`}>
              {user.role === "TEACHER" ? "Bài đã giao" : "Bài được giao"}
            </Link>
          )}
        </nav>
        <span>
          {user?.fullName} <button onClick={onLogout}>Đăng xuất</button>
        </span>
      </header>
      <main style={{ maxWidth: 960, margin: "32px auto", padding: "0 24px" }}>{children}</main>
    </div>
  );
}
