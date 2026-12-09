import { BookOpen, CalendarDays, ClipboardList, FileText, GraduationCap, House, LogOut, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/useAuth.ts";
import { roleHome } from "../features/auth/roleHome.ts";
import "./app-layout.css";

interface AppLayoutProps {
  title: string;
  children: ReactNode;
}

export function AppLayout({ title, children }: AppLayoutProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const base = user ? roleHome(user.role) : "/";

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const onLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-layout" data-menu-open={menuOpen}>
      <header className="app-mobile-bar">
        <strong>IELTS &amp; SAT</strong>
        <button ref={menuButton} type="button" aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={menuOpen} aria-controls="app-sidebar" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </header>
      <aside id="app-sidebar" className="app-sidebar">
        <div className="app-brand"><GraduationCap aria-hidden="true" /><div><strong>IELTS &amp; SAT</strong><small>{title}</small></div></div>
        <nav aria-label="Điều hướng chính">
          {user?.role === "STUDENT" && <NavLink end to="/student" onClick={() => setMenuOpen(false)}><House aria-hidden="true" />Trang chủ</NavLink>}
          <NavLink to={user ? `${base}/classes` : "/"} onClick={() => setMenuOpen(false)}><BookOpen aria-hidden="true" />{user?.role === "STUDENT" ? "Lớp của tôi" : "Lớp học"}</NavLink>
          {user?.role === "TEACHER" && <NavLink to="/teacher/exams" onClick={() => setMenuOpen(false)}><FileText aria-hidden="true" />Đề thi</NavLink>}
          {user && (
            <NavLink to={`${base}/assignments`} onClick={() => setMenuOpen(false)}>
              <ClipboardList aria-hidden="true" />
              {user.role === "TEACHER" ? "Bài đã giao" : "Bài được giao"}
            </NavLink>
          )}
          {user?.role === "STUDENT" && <NavLink to="/student/schedule" onClick={() => setMenuOpen(false)}><CalendarDays aria-hidden="true" />Lịch học</NavLink>}
        </nav>
        <div className="app-account">
          <span>{user?.fullName}</span>
          <button type="button" onClick={onLogout}><LogOut aria-hidden="true" />Đăng xuất</button>
        </div>
      </aside>
      {menuOpen && <div className="app-drawer-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="app-content">{children}</main>
    </div>
  );
}
