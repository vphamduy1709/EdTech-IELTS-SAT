import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../classroom.api.ts";
import { session, cls, open, clickButton, setupClassroomPageTest } from "../pageHelpers.tsx";

vi.mock("../../classroom.api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../classroom.api.ts")>();
  const mocked = Object.fromEntries(Object.keys(actual).map((key) => [key, vi.fn()]));
  return { ...mocked, isTeacherDetail: actual.isTeacherDetail };
});

setupClassroomPageTest();

describe("[UC-02][US-CLS-05][FR-CLS-05] lịch buổi học trên trang lớp", () => {
  it("[TC-107][AC1-US-CLS-05] shows the class schedule from API-06, saves edits and creates a session", async () => {
    vi.mocked(api.updateClass).mockResolvedValue(cls);
    vi.mocked(api.createSession).mockResolvedValue(session);
    open("TEACHER", "/teacher/classes/class-a");
    await screen.findByTestId("join-code");
    clickButton("Buổi học");
    const schedule = screen.getByRole("region", { name: "Lịch buổi học của lớp" });
    expect(within(schedule).getByRole("link")).toHaveAttribute("href", session.meetingUrl);
    clickButton("Sửa lớp");
    fireEvent.change(screen.getByLabelText("Tên lớp"), { target: { value: "IELTS sửa" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu lớp" }));
    await waitFor(() => expect(api.updateClass).toHaveBeenCalledWith("class-a", { name: "IELTS sửa", description: "Reading", targetBand: 6.5 }));
    await screen.findByTestId("join-code");
    clickButton("Thêm buổi học");
    fireEvent.change(screen.getByLabelText("Bắt đầu"), { target: { value: "2026-12-01T18:00" } });
    fireEvent.change(screen.getByLabelText("Kết thúc"), { target: { value: "2026-12-01T19:00" } });
    fireEvent.change(screen.getByLabelText("Link phòng học"), { target: { value: "https://zoom.us/j/123" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo buổi học" }));
    await waitFor(() => expect(api.createSession).toHaveBeenCalledWith("class-a", { startsAt: new Date("2026-12-01T18:00").toISOString(), endsAt: new Date("2026-12-01T19:00").toISOString(), meetingUrl: "https://zoom.us/j/123" }, expect.any(String)));
  });
});
