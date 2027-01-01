import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../../../../App.tsx";
import { student, EXPIRES, json, go, fetchMock, setupAuthPageTest } from "../helpers.ts";

setupAuthPageTest();

describe("[UC-01][US-AUTH-04][FR-AUTH-04] đăng nhập lại rồi quay về phòng thi", () => {
  it.each([
    ["the exam being taken", "/student/assignments/a1", "/student/assignments/a1"],
    ["the student home when the path leaves the app", "//evil.example/student", "/student"],
  ])("[TC-068][AC4-US-AUTH-04] returns to %s after signing in again", async (_target, next, expected) => {
    fetchMock().mockResolvedValueOnce(json(200, { data: { user: student, expiresAt: EXPIRES } }));
    go(`/login?reauth=1&next=${encodeURIComponent(next)}`);
    render(<App />);
    expect(screen.getByText(/Bài làm đang lưu trên máy này vẫn được giữ/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: student.email } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Password123!" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

    await waitFor(() => expect(window.location.pathname).toBe(expected));
  });
});
