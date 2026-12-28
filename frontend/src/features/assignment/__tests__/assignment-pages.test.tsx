import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import type { TeacherClass } from "../../classroom/classroom.api.ts";
import type { StudentAssignment, TeacherAssignment } from "../assignment.api.ts";

const activeClass: TeacherClass = {
  id: "10d74614-539f-40d0-afc6-c9921599dd7e",
  teacherId: "teacher",
  name: "Lớp A",
  description: "",
  targetBand: 6.5,
  archivedAt: null,
  joinCode: "ABC234",
};
const archivedClass: TeacherClass = {
  ...activeClass,
  id: "16e0c4d3-9616-49d2-b3fb-78fa9365d1c3",
  name: "Lớp lưu trữ",
  archivedAt: "2026-12-03T00:00:00.000Z",
};
const assignment: TeacherAssignment = {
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

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
const pageResponse = (data: unknown[], page = 1, pageSize = 10, total = data.length) =>
  json({ data, pagination: { page, pageSize, total } });

function open(role: "TEACHER" | "STUDENT", path: string) {
  window.localStorage.setItem("edtech.auth.user", JSON.stringify({
    id: "user", fullName: "Demo", email: "demo@example.com",
    role, organizationId: "org", timezone: "Asia/Ho_Chi_Minh",
  }));
  window.history.replaceState({}, "", path);
  render(<App />);
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("[FR-ASG-01] giao bài từ ngân hàng đề", () => {
  it("lấy đề ở trang sau và đưa lỗi server về đúng ô mà vẫn giữ dữ liệu", async () => {
    const fetchMock = vi.fn(async (input: string, init: RequestInit) => {
      const url = new URL(input, "http://localhost");
      if (url.pathname === "/api/v1/classes") return pageResponse([activeClass, archivedClass], 1, 100);
      if (url.pathname === "/api/v1/exams") {
        expect(url.searchParams.get("status")).toBe("PUBLISHED");
        const examPage = Number(url.searchParams.get("page"));
        if (examPage === 1) return pageResponse([{ examId: "draft", status: "DRAFT", skill: "WRITING", title: "Bản nháp" }], 1, 100, 101);
        return pageResponse([{ examId: assignment.examId, status: "PUBLISHED", skill: "WRITING", title: assignment.title }], 2, 100, 101);
      }
      if (init.method === "POST") {
        return json({ error: {
          code: "INVALID_ASSIGNMENT_WINDOW", message: "Dữ liệu không hợp lệ.",
          details: [{ path: "/deadline", message: "Hãy kiểm tra lại hạn nộp." }],
        } }, 422);
      }
      return pageResponse([]);
    });
    vi.stubGlobal("fetch", fetchMock);
    open("TEACHER", `/teacher/assignments?classId=${activeClass.id}`);
    // Nhãn theo wireframe T-013: Giáo viên thấy "Bài đã giao".
    expect(screen.getByRole("heading", { level: 1, name: "Bài đã giao" })).toBeVisible();
    expect(screen.getByRole("navigation", { name: "Điều hướng chính" })).toHaveTextContent("Bài đã giao");
    expect(screen.queryByRole("link", { name: "Bài được giao" })).not.toBeInTheDocument();
    const openForm = screen.getByRole("button", { name: "Giao bài" });
    await screen.findByRole("option", { name: "Lớp A" });
    fireEvent.click(openForm);
    const form = within(await screen.findByRole("form", { name: "Thông tin giao bài" }));
    expect(form.getByLabelText("Lớp học")).toHaveValue(activeClass.id);
    expect(form.queryByRole("option", { name: "Lớp lưu trữ" })).not.toBeInTheDocument();
    await form.findByRole("option", { name: "Writing Task 2 · Writing" });
    expect(form.queryByRole("option", { name: "Bản nháp" })).not.toBeInTheDocument();
    fireEvent.change(form.getByLabelText("Đề đã xuất bản"), { target: { value: assignment.examId } });
    fireEvent.change(form.getByLabelText("Ngày mở"), { target: { value: "2026-12-04" } });
    fireEvent.change(form.getByLabelText("Giờ mở"), { target: { value: "17:00" } });
    fireEvent.change(form.getByLabelText("Ngày hết hạn"), { target: { value: "2026-12-04" } });
    fireEvent.change(form.getByLabelText("Giờ hết hạn"), { target: { value: "18:00" } });
    fireEvent.change(form.getByLabelText("Thời lượng (phút)"), { target: { value: "45" } });
    fireEvent.click(form.getByRole("button", { name: "Giao bài" }));
    expect(await form.findByText("Hãy kiểm tra lại hạn nộp.")).toBeVisible();
    expect(form.getByLabelText("Ngày hết hạn")).toHaveAttribute("aria-invalid", "true");
    expect(form.getByLabelText("Thời lượng (phút)")).toHaveValue(45);
  });
});

describe("[FR-ASG-02][FR-ASG-03] cổng vào bài dựa vào API chi tiết", () => {
  it("kiểm tra lại khi mở bài và hiển thị quá hạn nếu server đã đóng cổng", async () => {
    const openRow: StudentAssignment = {
      ...assignment, status: "OPEN", attemptId: null, canStartOrResume: true, serverNow: assignment.opensAt,
    };
    vi.stubGlobal("fetch", vi.fn(async (input: string) => {
      if (input.startsWith("/api/v1/classes?")) return pageResponse([activeClass]);
      if (input.startsWith("/api/v1/assignments?")) return pageResponse([openRow]);
      return json({ data: { ...openRow, status: "OVERDUE", canStartOrResume: false, serverNow: "2026-12-04T11:00:01Z" } });
    }));
    open("STUDENT", "/student/assignments");
    // Học sinh vẫn thấy "Bài được giao" (wireframe T-013).
    expect(within(screen.getByRole("navigation", { name: "Điều hướng chính" })).getByRole("link", { name: "Bài được giao" })).toBeVisible();
    const row = within(await screen.findByRole("row", { name: assignment.title }));
    const start = row.getByRole("button", { name: "Bắt đầu" });
    expect(start).toBeEnabled();
    fireEvent.click(start);
    expect(await screen.findByRole("heading", { name: assignment.title })).toBeVisible();
    expect(screen.getByText("Quá hạn", { exact: true })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Bắt đầu làm bài" })).not.toBeInTheDocument();
  });
});

describe("[FR-ASG-04] danh sách nộp", () => {
  it("phân trang danh sách và giữ band 0 khi đã chấm", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string) => {
      const url = new URL(input, "http://localhost");
      if (url.pathname === "/api/v1/classes") return pageResponse([activeClass]);
      if (!url.pathname.endsWith("/submissions")) return json({ data: assignment });
      const page = Number(url.searchParams.get("page"));
      const row = page === 1
        ? { studentId: "s1", fullName: "An", status: "NOT_SUBMITTED", submittedAt: null, band: null, gradeStatus: null }
        : { studentId: "s2", fullName: "Bình", status: "SUBMITTED", submittedAt: assignment.deadline, band: 0, gradeStatus: "PUBLISHED" };
      return pageResponse([row], page, 20, 21);
    }));
    open("TEACHER", `/teacher/assignments/${assignment.id}/submissions`);
    expect(await screen.findByRole("link", { name: "← Bài đã giao" })).toBeVisible();
    const firstRow = (await screen.findByRole("rowheader", { name: "An" })).closest("tr")!;
    expect(within(firstRow).getByText("Chưa nộp")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
    const secondRow = (await screen.findByRole("rowheader", { name: "Bình" })).closest("tr")!;
    expect(within(secondRow).getByText("Đã nộp", { exact: true })).toBeVisible();
    expect(within(secondRow).getByRole("cell", { name: "0" })).toBeVisible();
    const filters = within(screen.getByRole("group", { name: "Lọc danh sách nộp trên trang này" }));
    fireEvent.click(filters.getByRole("button", { name: "Chưa nộp", exact: true }));
    expect(screen.queryByRole("rowheader", { name: "Bình" })).not.toBeInTheDocument();
    expect(screen.getByText("Không có học sinh phù hợp trên trang này.")).toBeVisible();
  });
});
