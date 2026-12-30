import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";
import { ApiError } from "../../../lib/api-client.ts";
import * as api from "../exam.api.ts";
import type { GapFillQuestion, Question, TeacherReadingExam, TeacherWritingExam } from "../exam.types.ts";

vi.mock("../exam.api.ts", () => ({
  createExam: vi.fn(),
  listExams: vi.fn(),
  getExam: vi.fn(),
  saveDraft: vi.fn(),
  publishExam: vi.fn(),
  updateTitle: vi.fn(),
}));

const pagination = { page: 1, pageSize: 20, total: 2 };
const EXAM_ID = "10000000-0000-4000-8000-000000000001";

function gapQuestion(n: number, accepted: string[] = ["answer"]): GapFillQuestion {
  return { id: `q-${n}`, type: "GAP_FILL", number: n, content: `Sentence ${n} ___`, wordLimit: 2, acceptedAnswers: accepted };
}

function readingExam(questions: Question[], patch: Partial<TeacherReadingExam> = {}): TeacherReadingExam {
  return {
    examId: EXAM_ID, title: "Reading Mock 02", skill: "READING", status: "DRAFT", contentLocked: false,
    passages: [{ id: "p-1", title: "Teenage sleep", content: "A  First paragraph.\n\nB  Second paragraph.",
      groups: [{ id: "g-1", instructions: "Complete the sentences.", questions }] }],
    ...patch,
  };
}

const writingExam: TeacherWritingExam = {
  examId: EXAM_ID, title: "Writing Task 2", skill: "WRITING", status: "DRAFT", contentLocked: false, prompt: "", minWords: 250,
};

function openAsTeacher(path: string) {
  localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "t1", fullName: "Cô Lan", email: "lan@example.com", role: "TEACHER", organizationId: "org", timezone: "Asia/Ho_Chi_Minh" }));
  window.history.replaceState({}, "", path);
  return render(<App />);
}

const questionCard = (n: number) => screen.getByRole("article", { name: `Câu ${n}` });
const scrollIntoView = vi.fn();

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.mocked(api.listExams).mockResolvedValue({
    data: [
      { examId: "e1", title: "Reading Mock 01", skill: "READING", status: "PUBLISHED", contentLocked: true },
      { examId: "e2", title: "Writing Task 2 · Remote work", skill: "WRITING", status: "DRAFT", contentLocked: false },
    ],
    pagination,
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetAllMocks();
});

describe("[FR-EXM-01][FR-EXM-03] Exam list and creation", () => {
  it("lists exams with skill, status and lock badges, filters on the client and by status on the server", async () => {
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

  it("requires a title, then creates a Writing exam with an Idempotency-Key and opens the editor", async () => {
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

  it("reuses the Idempotency-Key when the network fails before an answer", async () => {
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

describe("[FR-EXM-02] Reading editor form follows the question type", () => {
  it("switches an empty question to TFNG without asking and shows statement, variant and 3 answers only", async () => {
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

  it("[AC-003-02] asks before clearing a question that has data; keeping the old type changes nothing", async () => {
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

  it("edits Multiple Choice options and Gap Fill answers, renumbers on reorder and saves the tree without numbers", async () => {
    const exam = readingExam([
      { id: "q-1", type: "MULTIPLE_CHOICE", number: 1, content: "When?", options: [{ id: "o1", text: "Monday" }, { id: "o2", text: "Tuesday" }], correctOptionId: null },
      gapQuestion(2, []),
    ]);
    vi.mocked(api.getExam).mockResolvedValue(exam);
    vi.mocked(api.saveDraft).mockImplementation(async () => exam);
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    const mcqCard = await screen.findByRole("article", { name: "Câu 1" });
    fireEvent.click(within(mcqCard).getByLabelText("Câu 1: đáp án đúng là B"));
    fireEvent.click(within(mcqCard).getByRole("button", { name: "+ Thêm lựa chọn" }));
    fireEvent.change(within(mcqCard).getByLabelText("Câu 1: lựa chọn C"), { target: { value: "Friday" } });
    fireEvent.click(within(mcqCard).getByRole("button", { name: "Câu 1: xóa lựa chọn B" }));

    const gapCard = questionCard(2);
    const answerInput = within(gapCard).getByLabelText(/Cách điền được chấp nhận/);
    fireEvent.change(answerInput, { target: { value: "sleep" } });
    fireEvent.keyDown(answerInput, { key: "Enter" });
    fireEvent.change(answerInput, { target: { value: "SLEEP" } });
    fireEvent.keyDown(answerInput, { key: "Enter" });
    expect(within(gapCard).getAllByText("sleep")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Đưa câu 2 lên" }));
    expect(within(questionCard(1)).getByLabelText("Câu có chỗ trống")).toBeInTheDocument();
    expect(screen.getByText("Có thay đổi chưa lưu")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalledTimes(1));
    const [examId, body] = vi.mocked(api.saveDraft).mock.calls[0];
    expect(examId).toBe(EXAM_ID);
    const questions = "passages" in body ? body.passages[0].groups[0].questions : [];
    expect(questions.map((q) => q.id)).toEqual(["q-2", "q-1"]);
    expect(questions[0]).toEqual({ id: "q-2", type: "GAP_FILL", content: "Sentence 2 ___", wordLimit: 2, acceptedAnswers: ["sleep"] });
    expect(questions[1]).toMatchObject({ options: [{ id: "o1", text: "Monday" }, { text: "Friday" }], correctOptionId: null });
    expect(await screen.findByText("Đã lưu nháp")).toBeInTheDocument();
  });

  it("[AC-003-03] adds, reorders and removes passages and groups with continuous numbering", async () => {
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

describe("[FR-EXM-04][TC-010] Publish guard marks the question without an answer", () => {
  const thirteen = () => readingExam(Array.from({ length: 13 }, (_, i) => gapQuestion(i + 1, i === 8 ? [] : ["answer"])));

  it("[AC-003-05] keeps the exam as draft, flags question 9, lists it in the outline and scrolls to it", async () => {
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

  it("saves pending changes before publishing, then shows the published state", async () => {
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

  it("asks before saving a published exam because it goes back to draft", async () => {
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

  it("[AC-003-07] makes an assigned exam read-only except for its title (BR-EXM-07)", async () => {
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

  it("reloads the exam when the server reports EXAM_LOCKED during save", async () => {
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

describe("[FR-EXM-03] Writing Task 2 editor", () => {
  it("[AC-003-04][AC-003-06] leaves minWords to the server default, previews the prompt and flags an empty prompt on publish", async () => {
    vi.mocked(api.getExam).mockResolvedValue(writingExam);
    vi.mocked(api.saveDraft).mockImplementation(async (_id, body) => ({ ...writingExam, prompt: "prompt" in body ? body.prompt : "" }));
    vi.mocked(api.publishExam).mockRejectedValueOnce(new ApiError(422, "EXAM_INVALID", "Đề chưa đủ điều kiện.", { prompt: "Đề bài không được rỗng." }));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByLabelText("Số từ tối thiểu")).toHaveValue(250);
    expect(screen.getByText("Write at least 250 words.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Xuất bản" }));
    expect(await screen.findByText("Đề bài không được rỗng.")).toBeInTheDocument();
    expect(screen.getByLabelText("Đề bài")).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(screen.getByLabelText("Đề bài"), { target: { value: "Discuss both views.\n\nGive your opinion." } });
    fireEvent.change(screen.getByLabelText("Số từ tối thiểu"), { target: { value: "" } });
    expect(screen.getByText("Write at least 250 words.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalledWith(EXAM_ID, { prompt: "Discuss both views.\n\nGive your opinion." }));
  });

  it("rejects a non-positive minimum word count before calling the server", async () => {
    vi.mocked(api.getExam).mockResolvedValue({ ...writingExam, prompt: "Prompt" });
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    fireEvent.change(await screen.findByLabelText("Số từ tối thiểu"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" }));
    expect(await screen.findByText("Số từ tối thiểu phải là số nguyên dương.")).toBeInTheDocument();
    expect(api.saveDraft).not.toHaveBeenCalled();
  });

  it("shows a load error with a link back to the list", async () => {
    vi.mocked(api.getExam).mockRejectedValue(new ApiError(404, "NOT_FOUND", "Không tìm thấy đề.", {}));
    openAsTeacher(`/teacher/exams/${EXAM_ID}`);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tìm thấy đề.");
    expect(screen.getByRole("link", { name: "Về danh sách đề" })).toHaveAttribute("href", "/teacher/exams");
  });
});
