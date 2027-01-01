import { cleanup, render } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import App from "../../../App.tsx";
import type { TeacherClass } from "../../classroom/classroom.api.ts";
import type { TeacherAssignment } from "../assignment.api.ts";

export const activeClass: TeacherClass = {
  id: "10d74614-539f-40d0-afc6-c9921599dd7e",
  teacherId: "teacher",
  name: "Lớp A",
  description: "",
  targetBand: 6.5,
  archivedAt: null,
  joinCode: "ABC234",
};

export const assignment: TeacherAssignment = {
  id: "f52aac22-fc70-424a-b9f0-d55fe97254a2",
  classId: activeClass.id,
  examId: "5820c7d8-2599-457d-ae87-a20b3f8e119a",
  title: "Writing Task 2",
  skill: "WRITING",
  opensAt: "2026-12-04T10:00:00.000Z",
  deadline: "2026-12-04T11:00:00.000Z",
  createdAt: "2026-12-03T00:00:00.000Z",
  durationMinutes: 45,
};

export const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });

export const pageResponse = (data: unknown[], page = 1, pageSize = 10, total = data.length) =>
  json({ data, pagination: { page, pageSize, total } });

export function open(role: "TEACHER" | "STUDENT", path: string) {
  window.localStorage.setItem("edtech.auth.user", JSON.stringify({
    id: "user", fullName: "Demo", email: "demo@example.com",
    role, organizationId: "org", timezone: "Asia/Ho_Chi_Minh",
  }));
  window.history.replaceState({}, "", path);
  render(<App />);
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupAssignmentPageTest() {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });
}
