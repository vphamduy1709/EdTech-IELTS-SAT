import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../exam.api.ts";
import { EXAM_ID, writingExam, openAsTeacher, setupExamPageTest } from "../pageHelpers.tsx";

vi.mock("../../exam.api.ts", () => ({
  createExam: vi.fn(),
  listExams: vi.fn(),
  getExam: vi.fn(),
  saveDraft: vi.fn(),
  publishExam: vi.fn(),
  updateTitle: vi.fn(),
}));

setupExamPageTest();

describe("[UC-04][US-EXM-01][FR-EXM-01] danh sách và tạo đề", () => {
  it("[TECH] lists exams with skill, status and lock badges, filters on the client and by status on the server", async () => {
    openAsTeacher("/teacher/exams");
    const table = await screen.findByRole("table");
    expect(within(table).getByRole("link", { name: "Reading Mock 01" })).toBeInTheDocument();
    expect(within(table).getByText("Đã khóa")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Đề thi" })).toHaveAttribute("href", "/teacher/exams");

    fireEvent.click(screen.getByRole("button", { name: "Writing" }));
    expect(within(table).queryByRole("link", { name: "Reading Mock 01" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Tìm theo tên đề"), { target: { value: "khong co" } });
    expect(await screen.findByText("Không có đề nào khớp bộ lọc.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Nháp" }));
    await waitFor(() => expect(api.listExams).toHaveBeenLastCalledWith({ status: "DRAFT", page: 1, pageSize: 20 }));
  });

  it("[TECH] requires a title, then creates a Writing exam with an Idempotency-Key and opens the editor", async () => {
    vi.mocked(api.createExam).mockResolvedValue(writingExam);
    vi.mocked(api.getExam).mockResolvedValue(writingExam);
    openAsTeacher("/teacher/exams");
    fireEvent.click(await screen.findByRole("button", { name: "+ Tạo đề Writing" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nhập tiêu đề");
    fireEvent.change(screen.getByLabelText("Tiêu đề đề thi"), { target: { value: "Writing Task 2" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Tạo đề Writing" }));
    await waitFor(() => expect(api.createExam).toHaveBeenCalledWith({ title: "Writing Task 2", skill: "WRITING" }, expect.any(String)));
    expect(await screen.findByLabelText("Đề bài")).toBeInTheDocument();
    expect(window.location.pathname).toBe(`/teacher/exams/${EXAM_ID}`);
  });

  it("[TECH] reuses the Idempotency-Key when the network fails before an answer", async () => {
    vi.mocked(api.createExam).mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(writingExam);
    vi.mocked(api.getExam).mockResolvedValue(writingExam);
    openAsTeacher("/teacher/exams");
    fireEvent.change(await screen.findByLabelText("Tiêu đề đề thi"), { target: { value: "Reading A" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Tạo đề Reading" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to fetch");
    fireEvent.click(screen.getByRole("button", { name: "+ Tạo đề Reading" }));
    await screen.findByLabelText("Đề bài");
    const [first, second] = vi.mocked(api.createExam).mock.calls;
    expect(second[1]).toBe(first[1]);
    expect(first[0]).toEqual({ title: "Reading A", skill: "READING" });
  });
});
