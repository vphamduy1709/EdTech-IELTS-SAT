import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../../../App.tsx";
import { STORAGE_KEY, student, EXPIRES, json, go, fetchMock, setupAuthPageTest } from "../helpers.ts";

setupAuthPageTest();

describe("[UC-01][US-AUTH-01][FR-AUTH-01] form đăng ký", () => {
  it("[TC-073][AC2-US-AUTH-01] shows an error on each empty field and does not call the API", async () => {
    go("/register");
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Tạo tài khoản" }));

    expect(await screen.findByText("Vui lòng nhập họ và tên.")).toBeInTheDocument();
    expect(screen.getByText("Email không đúng định dạng.")).toBeInTheDocument();
    expect(screen.getByText("Mật khẩu phải có ít nhất 8 ký tự.")).toBeInTheDocument();
    expect(fetchMock()).not.toHaveBeenCalled();
  });

  it("[TC-072][AC2-US-AUTH-01] rejects a password shorter than 8 characters at the password field", async () => {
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

  it("[TC-071][AC2-US-AUTH-01] shows a duplicate email error at the email field and keeps other values except password", async () => {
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

  it("[TC-070][AC1-US-AUTH-01] creates a student account, stores the session and lands on the student home", async () => {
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
