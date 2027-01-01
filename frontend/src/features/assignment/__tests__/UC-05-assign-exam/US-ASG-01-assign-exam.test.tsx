import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TeacherClass } from "../../../classroom/classroom.api.ts";
import { activeClass, assignment, json, pageResponse, open, setupAssignmentPageTest } from "../pageHelpers.tsx";

const archivedClass: TeacherClass = {
  ...activeClass,
  id: "16e0c4d3-9616-49d2-b3fb-78fa9365d1c3",
  name: "Lớp lưu trữ",
  archivedAt: "2026-12-03T00:00:00.000Z",
};

setupAssignmentPageTest();

describe("[UC-05][US-ASG-01][FR-ASG-01] giao bài từ ngân hàng đề", () => {
  it("[TC-145][AC2-US-ASG-01] lấy đề ở trang sau và đưa lỗi server về đúng ô mà vẫn giữ dữ liệu", async () => {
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
