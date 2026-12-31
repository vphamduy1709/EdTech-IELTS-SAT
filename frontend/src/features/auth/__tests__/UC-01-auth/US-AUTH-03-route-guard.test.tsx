import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../../../App.tsx";
import { STORAGE_KEY, student, go, setupAuthPageTest } from "../helpers.ts";

setupAuthPageTest();

describe("[UC-01][US-AUTH-03][FR-AUTH-03] chặn trang theo vai trò (server vẫn kiểm tra)", () => {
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
