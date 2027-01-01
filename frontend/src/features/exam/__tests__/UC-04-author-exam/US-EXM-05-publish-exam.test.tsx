import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../../../lib/api-client.ts";
import * as api from "../../exam.api.ts";
import {
  EXAM_ID,
  gapQuestion,
  readingExam,
  openAsTeacher,
  questionCard,
  scrollIntoView,
  setupExamPageTest,
} from "../pageHelpers.tsx";

vi.mock("../../exam.api.ts", () => ({
  createExam: vi.fn(),
  listExams: vi.fn(),
  getExam: vi.fn(),
  saveDraft: vi.fn(),
  publishExam: vi.fn(),
  updateTitle: vi.fn(),
}));

setupExamPageTest();

describe("[UC-04][US-EXM-05][FR-EXM-04] xuất bản và khóa đề đã giao", () => {
  const thirteen = () => readingExam(Array.from({ length: 13 }, (_, i) => gapQuestion(i + 1, i === 8 ? [] : ["answer"])));

  it("[TC-010][AC1-US-EXM-05] keeps the exam as draft, flags question 9, lists it in the outline and scrolls to it", async () => {
    vi.mocked(api.getExam).mockResolvedValue(thirteen());
    vi.mocked(api.publishExam).mockRejectedValue(new ApiError(422, "EXAM_INVALID", "Đề chưa đủ điều kiện xuất bản.", {
      "passages/0/groups/0/questions/8/acceptedAnswers": "Câu 9: thiếu đáp án được chấp nhận.",
    }));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.click(await screen.findByRole("button", { name: "Xuất bản" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Chưa xuất bản được: còn 1 lỗi cần sửa");
    expect(alert).toHaveTextContent("Đề vẫn ở trạng thái Nháp");
    expect(api.saveDraft).not.toHaveBeenCalled();
    const card = questionCard(9);
    expect(card).toHaveClass("has-issue");
    expect(within(card).getByText("Câu 9: thiếu đáp án được chấp nhận.")).toBeInTheDocument();
    expect(questionCard(8)).not.toHaveClass("has-issue");
    expect(screen.getByRole("link", { name: "Câu 9 cần sửa" })).toHaveAttribute("href", "#exam-q-q-9");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(card);
    expect(screen.getByText("Nháp")).toBeInTheDocument();

    scrollIntoView.mockClear();
    fireEvent.click(within(alert).getByRole("button", { name: "Tới câu 9" }));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  });

  it("[TC-130][AC4-US-EXM-05] saves pending changes before publishing, then shows the published state", async () => {
    const fixed = thirteen();
    const published = { ...fixed, status: "PUBLISHED" as const };
    vi.mocked(api.getExam).mockResolvedValue(fixed);
    vi.mocked(api.saveDraft).mockResolvedValue(fixed);
    vi.mocked(api.publishExam).mockResolvedValue(published);
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    const input = within(await screen.findByRole("article", { name: "Câu 9" })).getByLabelText(/Cách điền được chấp nhận/);
    fireEvent.change(input, { target: { value: "melatonin" } });
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole("button", { name: "Xuất bản" }));
    await waitFor(() => expect(api.publishExam).toHaveBeenCalledWith(EXAM_ID));
    expect(api.saveDraft).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.saveDraft).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(api.publishExam).mock.invocationCallOrder[0]);
    expect(await screen.findByText("Đã xuất bản", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đã xuất bản" })).toBeDisabled();
  });

  it("[TC-132][AC5-US-EXM-05] asks before saving a published exam because it goes back to draft", async () => {
    vi.mocked(api.getExam).mockResolvedValue(readingExam([gapQuestion(1)], { status: "PUBLISHED" }));
    vi.mocked(api.saveDraft).mockResolvedValue(readingExam([gapQuestion(1)]));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.change(await screen.findByLabelText("Tiêu đề passage 1"), { target: { value: "New title" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    const dialog = screen.getByRole("alertdialog", { name: "Lưu sẽ đưa đề về Nháp" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(dialog).not.toBeInTheDocument();
    expect(api.saveDraft).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu và đưa về Nháp" }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Nháp")).toBeInTheDocument();
  });

  it("[TC-128][AC3-US-EXM-05] makes an assigned exam read-only except for its title (BR-EXM-07)", async () => {
    const locked = readingExam([gapQuestion(1)], { status: "PUBLISHED", contentLocked: true });
    vi.mocked(api.getExam).mockResolvedValue(locked);
    vi.mocked(api.updateTitle).mockResolvedValue({ ...locked, title: "Reading Mock 02 (2026)" });
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByText("Đề đã được giao nên nội dung bị khóa")).toBeInTheDocument();
    expect(screen.getByLabelText("Nội dung passage 1")).toBeDisabled();
    expect(screen.getByLabelText("Dạng câu 1")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Xuất bản" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Xóa câu 1" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Tiêu đề đề thi"), { target: { value: "Reading Mock 02 (2026)" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu tiêu đề" }));
    await waitFor(() => expect(api.updateTitle).toHaveBeenCalledWith(EXAM_ID, "Reading Mock 02 (2026)"));
    expect(await screen.findByText("Đã đổi tiêu đề")).toBeInTheDocument();
  });

  it("[TC-128][AC3-US-EXM-05] reloads the exam when the server reports EXAM_LOCKED during save", async () => {
    const before = readingExam([gapQuestion(1)]);
    vi.mocked(api.getExam).mockResolvedValueOnce(before).mockResolvedValueOnce({ ...before, contentLocked: true });
    vi.mocked(api.saveDraft).mockRejectedValue(new ApiError(409, "EXAM_LOCKED", "Đề đã được giao.", {}));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.change(await screen.findByLabelText("Tiêu đề passage 1"), { target: { value: "Changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    expect(await screen.findByText("Thay đổi chưa được lưu. Chỉ sửa được tiêu đề.")).toBeInTheDocument();
    expect(screen.getByLabelText("Tiêu đề passage 1")).toHaveValue("Teenage sleep");
    expect(screen.getByLabelText("Tiêu đề passage 1")).toBeDisabled();
  });
});
