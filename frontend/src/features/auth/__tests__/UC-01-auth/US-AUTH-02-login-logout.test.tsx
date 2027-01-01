import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../../../App.tsx";
import { STORAGE_KEY, student, EXPIRES, json, go, fetchMock, setupAuthPageTest } from "../helpers.ts";

const teacher = { id: "u2", fullName: "Cô Lan", email: "lan@demo.com", role: "TEACHER", organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" };

setupAuthPageTest();

describe("[UC-01][US-AUTH-02][FR-AUTH-02] đăng nhập và đăng xuất", () => {
  it("[TC-075][AC2-US-AUTH-02] shows one generic message for wrong credentials without marking any field", async () => {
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

  it("[TC-074][AC1-US-AUTH-02] logs in a teacher and routes to the teacher home", async () => {
    fetchMock().mockResolvedValueOnce(json(200, { data: { user: teacher, expiresAt: EXPIRES } }));
    go("/login");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: teacher.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByRole("heading", { name: "Lớp học" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/teacher/classes");
  });

  it("[TC-002][AC1-US-AUTH-02] logs out, clears the session and blocks internal pages afterwards", async () => {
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

  it("[TC-002][AC1-US-AUTH-02] sends a guest from an internal page to /login", async () => {
    go("/teacher");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Đăng nhập" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });
});
