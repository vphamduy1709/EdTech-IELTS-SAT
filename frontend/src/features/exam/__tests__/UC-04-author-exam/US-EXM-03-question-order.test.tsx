import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../exam.api.ts";
import { EXAM_ID, gapQuestion, readingExam, openAsTeacher, setupExamPageTest } from "../pageHelpers.tsx";

vi.mock("../../exam.api.ts", () => ({
  createExam: vi.fn(),
  listExams: vi.fn(),
  getExam: vi.fn(),
  saveDraft: vi.fn(),
  publishExam: vi.fn(),
  updateTitle: vi.fn(),
}));

setupExamPageTest();

describe("[UC-04][US-EXM-03][FR-EXM-05] thêm, xóa, đổi thứ tự passage và nhóm câu", () => {
  it("[TC-120][AC1-US-EXM-03] adds, reorders and removes passages and groups with continuous numbering", async () => {
    vi.mocked(api.getExam).mockResolvedValue(readingExam([gapQuestion(1)]));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    await screen.findByLabelText("Nội dung passage 1");
    fireEvent.click(screen.getByRole("button", { name: "+ Thêm nhóm câu vào passage 1" }));
    expect(screen.getByLabelText("Dạng câu 2")).toHaveValue("MULTIPLE_CHOICE");
    fireEvent.click(screen.getByRole("button", { name: "Đưa nhóm Câu 2 lên" }));
    expect(screen.getByLabelText("Dạng câu 1")).toHaveValue("MULTIPLE_CHOICE");
    fireEvent.click(screen.getByRole("button", { name: "Nhân bản câu 2" }));
    expect(screen.getByLabelText("Dạng câu 3")).toHaveValue("GAP_FILL");

    const addPassage = screen.getAllByRole("button", { name: "+ Thêm passage" })[0];
    fireEvent.click(addPassage);
    fireEvent.click(addPassage);
    expect(screen.getByLabelText("Tiêu đề passage 3")).toBeInTheDocument();
    expect(addPassage).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Đưa passage 3 lên" }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa passage 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa nhóm Câu 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa câu 2" }));
    expect(screen.getByLabelText("Dạng câu 1")).toHaveValue("GAP_FILL");
    expect(screen.queryByLabelText("Dạng câu 3")).not.toBeInTheDocument();
  });
});
