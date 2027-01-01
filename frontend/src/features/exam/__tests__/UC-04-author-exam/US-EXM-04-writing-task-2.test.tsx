import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../../lib/api-client.ts";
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

describe("[UC-04][US-EXM-04][FR-EXM-03] soạn đề Writing Task 2", () => {
  it("[TC-009][AC1-US-EXM-04] leaves minWords to the server default of 250 and previews the prompt", async () => {
    vi.mocked(api.getExam).mockResolvedValue(writingExam);
    vi.mocked(api.saveDraft).mockImplementation(async (_id, body) => ({ ...writingExam, prompt: "prompt" in body ? body.prompt : "" }));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByLabelText("Số từ tối thiểu")).toHaveValue(250);
    expect(screen.getByText("Write at least 250 words.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Đề bài"), { target: { value: "Discuss both views.\n\nGive your opinion." } });
    fireEvent.change(screen.getByLabelText("Số từ tối thiểu"), { target: { value: "" } });
    expect(screen.getByText("Write at least 250 words.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalledWith(EXAM_ID, { prompt: "Discuss both views.\n\nGive your opinion." }));
  });

  it("[TC-122][AC2-US-EXM-04] flags an empty prompt on publish", async () => {
    vi.mocked(api.getExam).mockResolvedValue(writingExam);
    vi.mocked(api.publishExam).mockRejectedValueOnce(new ApiError(422, "EXAM_INVALID", "Đề chưa đủ điều kiện.", { prompt: "Đề bài không được rỗng." }));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.click(await screen.findByRole("button", { name: "Xuất bản" }));
    expect(await screen.findByText("Đề bài không được rỗng.")).toBeInTheDocument();
    expect(screen.getByLabelText("Đề bài")).toHaveAttribute("aria-invalid", "true");
  });

  it("[TC-123][AC3-US-EXM-04] rejects a non-positive minimum word count before calling the server", async () => {
    vi.mocked(api.getExam).mockResolvedValue({ ...writingExam, prompt: "Prompt" });
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.change(await screen.findByLabelText("Số từ tối thiểu"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    expect(await screen.findByText("Số từ tối thiểu phải là số nguyên dương.")).toBeInTheDocument();
    expect(api.saveDraft).not.toHaveBeenCalled();
  });

  it("[TECH] shows a load error with a link back to the list", async () => {
    vi.mocked(api.getExam).mockRejectedValue(new ApiError(404, "NOT_FOUND", "Không tìm thấy đề.", {}));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tìm thấy đề.");
    expect(screen.getByRole("link", { name: "Về danh sách đề" })).toHaveAttribute("href", "/teacher/exams");
  });
});
