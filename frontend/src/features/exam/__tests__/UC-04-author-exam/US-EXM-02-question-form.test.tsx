import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as api from "../../exam.api.ts";
import {
  EXAM_ID,
  gapQuestion,
  readingExam,
  openAsTeacher,
  questionCard,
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

describe("[UC-04][US-EXM-02][FR-EXM-02] form câu hỏi đổi theo dạng câu", () => {
  it("[TC-008][AC1-US-EXM-02] switches an empty question to TFNG without asking and shows statement, variant and 3 answers only", async () => {
    vi.mocked(api.getExam).mockResolvedValue(readingExam([
      { id: "q-1", type: "MULTIPLE_CHOICE", number: 1, content: "", options: [{ id: "o1", text: "" }, { id: "o2", text: "" }], correctOptionId: null },
    ]));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByLabelText("Nội dung passage 1")).toHaveValue("A  First paragraph.\n\nB  Second paragraph.");
    expect(within(questionCard(1)).getByLabelText("Câu 1: lựa chọn A")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Dạng câu 1"), { target: { value: "TRUE_FALSE_NOT_GIVEN" } });
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    const card = questionCard(1);
    expect(within(card).getByLabelText("Nhận định")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "True / False / NG" })).toHaveAttribute("aria-pressed", "true");
    for (const label of ["TRUE", "FALSE", "NOT GIVEN"]) expect(within(card).getByRole("button", { name: label })).toBeInTheDocument();
    expect(within(card).queryByLabelText("Câu 1: lựa chọn A")).not.toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: "FALSE" }));
    fireEvent.click(within(card).getByRole("button", { name: "Yes / No / NG" }));
    expect(within(card).getByRole("button", { name: "NO" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "+ Thêm câu · True/False/Not Given" }));
    expect(screen.getByLabelText("Dạng câu 2")).toHaveValue("TRUE_FALSE_NOT_GIVEN");
    expect(within(questionCard(2)).getByRole("button", { name: "Yes / No / NG" })).toHaveAttribute("aria-pressed", "true");
  });

  it("[TC-119][AC2-US-EXM-02] asks before clearing a question that has data; keeping the old type changes nothing", async () => {
    vi.mocked(api.getExam).mockResolvedValue(readingExam([
      { id: "q-6", type: "TRUE_FALSE_NOT_GIVEN", number: 1, content: "Mineral wool is heavier.", variant: "TFNG", correctValue: "FALSE" },
    ]));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.change(await screen.findByLabelText("Dạng câu 1"), { target: { value: "GAP_FILL" } });
    const dialog = screen.getByRole("alertdialog", { name: "Đổi câu 1 sang Điền từ?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Giữ dạng cũ" }));
    expect(within(questionCard(1)).getByLabelText("Nhận định")).toHaveValue("Mineral wool is heavier.");

    fireEvent.change(screen.getByLabelText("Dạng câu 1"), { target: { value: "GAP_FILL" } });
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Đổi dạng" }));
    expect(within(questionCard(1)).getByLabelText("Câu có chỗ trống")).toHaveValue("");
  });

  /** Đề có câu 1 trắc nghiệm và câu 2 điền từ. */
  function openTwoQuestionExam() {
    const exam = readingExam([
      { id: "q-1", type: "MULTIPLE_CHOICE", number: 1, content: "When?", options: [{ id: "o1", text: "Monday" }, { id: "o2", text: "Tuesday" }], correctOptionId: null },
      gapQuestion(2, []),
    ]);
    vi.mocked(api.getExam).mockResolvedValue(exam);
    vi.mocked(api.saveDraft).mockImplementation(async () => exam);
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
  }

  /** Lưu nháp và trả về các câu hỏi đã gửi lên API. */
  async function saveAndReadQuestions() {
    expect(screen.getByText("Có thay đổi chưa lưu")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalledTimes(1));
    const [examId, body] = vi.mocked(api.saveDraft).mock.calls[0];
    expect(examId).toBe(EXAM_ID);
    expect(await screen.findByText("Đã lưu nháp")).toBeInTheDocument();
    return "passages" in body ? body.passages[0].groups[0].questions : [];
  }

  it("[TC-116][AC1-US-EXM-02] edits Multiple Choice options and clears the correct answer when its option is removed", async () => {
    openTwoQuestionExam();
    const mcqCard = await screen.findByRole("article", { name: "Câu 1" });
    fireEvent.click(within(mcqCard).getByLabelText("Câu 1: đáp án đúng là B"));
    fireEvent.click(within(mcqCard).getByRole("button", { name: "+ Thêm lựa chọn" }));
    fireEvent.change(within(mcqCard).getByLabelText("Câu 1: lựa chọn C"), { target: { value: "Friday" } });
    fireEvent.click(within(mcqCard).getByRole("button", { name: "Câu 1: xóa lựa chọn B" }));

    const questions = await saveAndReadQuestions();
    expect(questions[0]).toMatchObject({ id: "q-1", options: [{ id: "o1", text: "Monday" }, { text: "Friday" }], correctOptionId: null });
  });

  it("[TC-117][AC1-US-EXM-02] edits Gap Fill answers, renumbers on reorder and saves the tree without numbers", async () => {
    openTwoQuestionExam();
    await screen.findByRole("article", { name: "Câu 1" });
    const gapCard = questionCard(2);
    const answerInput = within(gapCard).getByLabelText(/Cách điền được chấp nhận/);
    fireEvent.change(answerInput, { target: { value: "sleep" } });
    fireEvent.keyDown(answerInput, { key: "Enter" });
    fireEvent.change(answerInput, { target: { value: "SLEEP" } });
    fireEvent.keyDown(answerInput, { key: "Enter" });
    expect(within(gapCard).getAllByText("sleep")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Đưa câu 2 lên" }));
    expect(within(questionCard(1)).getByLabelText("Câu có chỗ trống")).toBeInTheDocument();

    const questions = await saveAndReadQuestions();
    expect(questions.map((q) => q.id)).toEqual(["q-2", "q-1"]);
    expect(questions[0]).toEqual({ id: "q-2", type: "GAP_FILL", content: "Sentence 2 ___", wordLimit: 2, acceptedAnswers: ["sleep"] });
  });
});
