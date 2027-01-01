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

describe("[UC-04][US-EXM-01][FR-EXM-01] giới hạn 3 passage", () => {
  it("[TC-115][AC2-US-EXM-01] không cho thêm passage thứ 4 và giữ nguyên nội dung đã nhập", async () => {
    vi.mocked(api.getExam).mockResolvedValue(readingExam([gapQuestion(1)]));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    await screen.findByLabelText("Nội dung passage 1");
    const add = screen.getAllByRole("button", { name: "+ Thêm passage" })[0];
    fireEvent.click(add);
    fireEvent.click(add);
    fireEvent.change(screen.getByLabelText("Nội dung passage 3"), { target: { value: "Third passage." } });
    expect(add).toBeDisabled();
    fireEvent.click(add);
    expect(screen.queryByLabelText("Nội dung passage 4")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nội dung passage 3")).toHaveValue("Third passage.");
    expect(screen.getByLabelText("Nội dung passage 1")).toHaveValue("A  First paragraph.\n\nB  Second paragraph.");
  });
});
