import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import App from "../../../App.tsx";
import * as api from "../classroom.api.ts";
import { ApiError } from "../../../lib/api-client.ts";

export const session: api.SessionView = { id: "s1", classId: "class-a", className: "IELTS A", startsAt: "2026-12-08T11:00:00Z", endsAt: "2026-12-08T12:00:00Z", meetingUrl: "https://zoom.us/j/1" };
export const cls: api.TeacherClassDetail = { id: "class-a", teacherId: "t1", name: "IELTS A", description: "Reading", targetBand: 6.5, archivedAt: null, joinCode: "AB2CD3", sessions: [session] };
export const roster: api.StudentRosterItem = { studentId: "s1", fullName: "An", joinedAt: "2026-11-30T00:00:00Z" };
export const pagination = { page: 1, pageSize: 10, total: 1 };

export function open(role: "TEACHER" | "STUDENT", path = `/${role.toLowerCase()}/classes`) {
  localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "user", fullName: "User", email: "user@example.com", role, organizationId: "org", timezone: "Asia/Ho_Chi_Minh" }));
  window.history.replaceState({}, "", path);
  return render(<App />);
}

export function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupClassroomPageTest() {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };
    vi.mocked(api.listClasses).mockResolvedValue({ data: [cls], pagination });
    vi.mocked(api.getClass).mockImplementation((id) => id === cls.id ? Promise.resolve(cls) : Promise.reject(new ApiError(404, "NOT_FOUND", "Không tìm thấy lớp.", {})));
    vi.mocked(api.listStudents).mockResolvedValue({ data: [roster], pagination });
    vi.mocked(api.listUpcomingSessions).mockResolvedValue({ data: [], pagination: { ...pagination, total: 0 } });
    vi.mocked(api.previewJoin).mockResolvedValue({ className: "IELTS B", teacherName: "Cô Lan" });
  });

  afterEach(() => { cleanup(); localStorage.clear(); vi.resetAllMocks(); vi.restoreAllMocks(); });
}
