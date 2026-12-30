import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import { ApiError, apiFetch, setUnauthorizedHandler } from "../../../lib/api-client.ts";

const STORAGE_KEY = "edtech.auth.user";
const student = { id: "u1", fullName: "Học sinh A", email: "a@demo.com", role: "STUDENT", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };
const teacher = { id: "u2", fullName: "Cô Lan", email: "lan@demo.com", role: "TEACHER", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };
const EXPIRES = "2026-12-02T10:00:00Z";

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function go(path: string) {
  window.history.pushState({}, "", path);
}

function fetchMock() {
  return vi.mocked(globalThis.fetch);
}

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async (path: string) => path === "/api/v1/auth/logout"
    ? new Response(null, { status: 204 })
    : json(200, { data: [], pagination: { page: 1, pageSize: 10, total: 0 } })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(null);
});

describe("[FR-AUTH-01] registration form", () => {
  it("shows an error on each empty field and does not call the API", async () => {
    go("/register");
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    expect(await screen.findByText("Vui lòng nhập họ và tên.")).toBeInTheDocument();
    expect(screen.getByText("Email không đúng định dạng.")).toBeInTheDocument();
    expect(screen.getByText("Mật khẩu phải có ít nhất 8 ký tự.")).toBeInTheDocument();
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it("[AC-001-02] rejects a password shorter than 8 characters at the password field", async () => {
    go("/register");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Họ và tên"), { target: { value: "An" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "an@demo.com" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "1234567" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    const pwd = screen.getByLabelText("Mật khẩu");
    expect(await screen.findByText("Mật khẩu phải có ít nhất 8 ký tự.")).toBeInTheDocument();
    expect(pwd).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid", "true");
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it("[AC-001-02] shows a duplicate email error at the email field and keeps other values except password", async () => {
    fetchMock().mockResolvedValueOnce(
      json(409, {
        error: {
          code: "EMAIL_IN_USE",
          message: "Email này đã được sử dụng.",
          details: [{ path: "/email", code: "EMAIL_IN_USE", message: "Email này đã được sử dụng." }],
        },
      }),
    );
    go("/register");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Họ và tên"), { target: { value: "An" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "dup@demo.com" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    expect(await screen.findByText("Email này đã được sử dụng.")).toHaveAttribute(
      "id",
      "email-error",
    );
    expect(screen.getByLabelText("Họ và tên")).toHaveValue("An");
    expect(screen.getByLabelText("Email")).toHaveValue("dup@demo.com");
    expect(screen.getByLabelText("Mật khẩu")).toHaveValue("");
  });

  it("[AC-001-01] creates a student account, stores the session and lands on the student home", async () => {
    fetchMock().mockResolvedValueOnce(json(201, { data: { user: student, expiresAt: EXPIRES } }));
    go("/register");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Họ và tên"), { target: { value: student.fullName } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: student.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByLabelText("Học sinh"));
    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    expect(await screen.findByRole("heading", { name: `Chào ${student.fullName}` })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)).toMatchObject({ role: "STUDENT" });
    expect(JSON.parse(fetchMock().mock.calls[0][1]!.body as string)).toMatchObject({ role: "STUDENT" });
  });
});

describe("[FR-AUTH-02] login and logout", () => {
  it("[AC-001-04] shows one generic message for wrong credentials without marking any field", async () => {
    fetchMock().mockResolvedValueOnce(
      json(401, { error: { code: "INVALID_CREDENTIALS", message: "Email hoặc mật khẩu không đúng.", details: [] } }),
    );
    go("/login");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: student.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "WrongPassword1" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByText("Email hoặc mật khẩu không đúng.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Mật khẩu")).not.toHaveAttribute("aria-invalid", "true");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("[AC-001-03] logs in a teacher and routes to the teacher home", async () => {
    fetchMock().mockResolvedValueOnce(json(200, { data: { user: teacher, expiresAt: EXPIRES } }));
    go("/login");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: teacher.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByRole("heading", { name: "Lớp học" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/teacher/classes");
  });

  it.each([
    ["the exam being taken", "/student/assignments/a1", "/student/assignments/a1"],
    ["the student home when the path leaves the app", "//evil.example/student", "/student"],
  ])("[FR-AUTH-04][TC-068][AC-015-07] returns to %s after signing in again", async (_target, next, expected) => {
    fetchMock().mockResolvedValueOnce(json(200, { data: { user: student, expiresAt: EXPIRES } }));
    go(`/login?reauth=1&next=${encodeURIComponent(next)}`);
    render(<App />);
    expect(screen.getByText(/Bài làm đang lưu trên máy này vẫn được giữ/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: student.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() => expect(window.location.pathname).toBe(expected));
  });

  it("[AC-001-05] logs out, clears the session and blocks internal pages afterwards", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(teacher));
    go("/teacher");
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => expect(window.location.pathname).toBe("/login"));
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(fetchMock()).toHaveBeenCalledWith(
      "/api/v1/auth/logout",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
  });
});

describe("[FR-AUTH-03] client-side route guard (server still enforces)", () => {
  it("sends a guest from an internal page to /login", async () => {
    go("/teacher");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Đăng nhập" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("ignores a stored session from the old lowercase role format", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: "u1", fullName: "A", email: "a@demo.com", role: "student" }));
    go("/student");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Đăng nhập" })).toBeInTheDocument();
  });

  it("sends a student who opens the teacher area back to the student home", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(student));
    go("/teacher");
    render(<App />);

    expect(await screen.findByRole("heading", { name: `Chào ${student.fullName}` })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student");
  });
});

describe("api-client", () => {
  it("maps JSON Pointer details[].path to field names and calls the unauthorized handler on 401", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock().mockResolvedValueOnce(
      json(422, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Dữ liệu không hợp lệ.",
          details: [{ path: "/password", code: "TOO_SMALL", message: "Mật khẩu quá ngắn." }],
        },
      }),
    );

    await expect(apiFetch("/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 422,
      fieldErrors: { password: "Mật khẩu quá ngắn." },
    });
    expect(handler).not.toHaveBeenCalled();

    fetchMock().mockResolvedValueOnce(json(401, { error: { code: "UNAUTHENTICATED", message: "x", details: [] } }));
    await expect(apiFetch("/classes")).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
