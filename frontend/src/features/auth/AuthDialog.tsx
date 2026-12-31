import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authLink } from "./authLink.ts";
import "./auth.css";

const TABS = [
  { path: "/login", label: "Đăng nhập" },
  { path: "/register", label: "Tạo tài khoản" },
] as const;

/** Hộp thoại chung của `/login` và `/register`; đóng lại thì về trang chủ. */
// AC: AC1-US-AUTH-04, AC2-US-AUTH-04, AC6-US-AUTH-04
export function AuthDialog({ children }: { children: ReactNode }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    element.querySelector("input")?.focus({ preventScroll: true });
    return () => element.close();
  }, []);

  return (
    <dialog
      className="auth-dialog"
      ref={dialog}
      aria-labelledby={id}
      onMouseDown={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      // `close` chạy bất đồng bộ; StrictMode đã mở lại hộp thoại thì bỏ qua lần đóng cũ.
      onClose={(event) => { if (!event.currentTarget.open) navigate(authLink("/", search)); }}
    >
      <div className="auth-head">
        <h2 id={id}>{TABS.find((tab) => tab.path === pathname)?.label}</h2>
        <button type="button" aria-label="Đóng" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button>
      </div>
      <nav className="auth-tabs" aria-label="Đăng nhập hoặc tạo tài khoản">
        {TABS.map(({ path, label }) => (
          <Link key={path} to={authLink(path, search)} replace aria-current={path === pathname ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      {children}
    </dialog>
  );
}
