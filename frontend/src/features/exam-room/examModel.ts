// Mô hình đề dùng chung cho phòng thi (T-028). Phòng thi Reading/Writing chỉ đọc mô hình này,
// nên cùng một giao diện chạy được với đề giả (mockData.ts) và đề an toàn từ API-28 (SafeExamDto).
// Giá trị đáp án là giá trị trên wire của API-29: MCQ = id phương án, TFNG = TRUE/FALSE/NOT_GIVEN
// (YNNG = YES/NO/NOT_GIVEN), điền từ = chuỗi. Mô hình không bao giờ chứa đáp án đúng (BR-TAKE-07).
import { readingExam, readingQuestionId, WRITING_QUESTION_ID, writingExam } from "./mockData.ts";
import type { SafeExamDto, SafeReadingQuestion } from "./live/attempt.api.ts";

export interface ChoiceOption {
  value: string;
  label: string;
}

export type ReadingQuestionModel = {
  id: string;
  number: number;
  /** Câu hỏi; điền từ dùng `___` để đánh dấu chỗ trống (có thể không có nếu chỗ trống nằm trong đoạn chung). */
  prompt: string;
} & (
  | { type: "mcq"; options: ChoiceOption[] }
  | { type: "tfng"; options: ChoiceOption[] }
  | { type: "gap_fill" }
);

export interface ReadingGroupModel {
  id: string;
  instruction: string;
  /** Đoạn chung của nhóm (ví dụ bảng/tóm tắt điền từ), placeholder đã đổi thành số câu. */
  sharedContent?: string;
  questions: ReadingQuestionModel[];
}

export interface ReadingPassageModel {
  id: string;
  title: string;
  paragraphs: string[];
  groups: ReadingGroupModel[];
}

export interface ReadingExamModel {
  skill: "reading";
  title: string;
  passages: ReadingPassageModel[];
}

export interface WritingExamModel {
  skill: "writing";
  title: string;
  /** Đoạn đề bài theo thứ tự hiển thị. */
  prompt: string[];
  minWords: number;
  essayQuestionId: string;
}

export type ExamModel = ReadingExamModel | WritingExamModel;

const TRUTH_OPTIONS: Record<"TFNG" | "YNNG", ChoiceOption[]> = {
  TFNG: [{ value: "TRUE", label: "True" }, { value: "FALSE", label: "False" }, { value: "NOT_GIVEN", label: "Not Given" }],
  YNNG: [{ value: "YES", label: "Yes" }, { value: "NO", label: "No" }, { value: "NOT_GIVEN", label: "Not Given" }],
};

export const truthOptions = (variant: "TFNG" | "YNNG") => TRUTH_OPTIONS[variant];

/** Tách văn bản nhiều đoạn (đề lưu đoạn cách nhau bằng dòng trống). */
export function paragraphsOf(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

// ---------------------------------------------------------------------------------------------
// Đề giả (T-022) → mô hình
// ---------------------------------------------------------------------------------------------

export const mockReadingModel: ReadingExamModel = {
  skill: "reading",
  title: "Reading Mock",
  passages: readingExam.passages.map((passage, index) => ({
    id: `mock-passage-${index + 1}`,
    title: passage.title,
    paragraphs: [...passage.paragraphs],
    groups: passage.groups.map((group) => ({
      id: `mock-group-${group.questions[0].number}`,
      instruction: group.instruction,
      questions: group.questions.map((question): ReadingQuestionModel => {
        const base = { id: readingQuestionId(question.number), number: question.number, prompt: question.prompt };
        if (question.type === "mcq_single") {
          return { ...base, type: "mcq", options: question.options.map((label, i) => ({ value: String.fromCharCode(65 + i), label })) };
        }
        if (question.type === "tfng") return { ...base, type: "tfng", options: truthOptions(question.variant) };
        return { ...base, type: "gap_fill" };
      }),
    })),
  })),
};

export const mockWritingModel: WritingExamModel = {
  skill: "writing",
  title: writingExam.title,
  prompt: [writingExam.prompt, writingExam.task, writingExam.instructions],
  minWords: writingExam.minWords,
  essayQuestionId: WRITING_QUESTION_ID,
};

// ---------------------------------------------------------------------------------------------
// SafeExamDto (API-28) → mô hình
// ---------------------------------------------------------------------------------------------

const PLACEHOLDER_RE = /\{\{q:([^}]*)\}\}/g;

function toQuestion(question: SafeReadingQuestion): ReadingQuestionModel {
  const base = { id: question.id, number: question.number, prompt: question.content };
  switch (question.type) {
    case "MULTIPLE_CHOICE":
      return { ...base, type: "mcq", options: question.options.map(({ id, text }) => ({ value: id, label: text })) };
    case "TRUE_FALSE_NOT_GIVEN":
      return { ...base, type: "tfng", options: truthOptions(question.variant) };
    case "GAP_FILL":
      return { ...base, type: "gap_fill" };
  }
}

// AC: AC3-US-TAKE-01
export function fromSafeExam(exam: SafeExamDto): ExamModel {
  if (exam.skill === "WRITING") {
    return {
      skill: "writing",
      title: exam.title,
      prompt: paragraphsOf(exam.prompt),
      minWords: exam.minWords,
      essayQuestionId: exam.essayQuestionId,
    };
  }
  return {
    skill: "reading",
    title: exam.title,
    passages: exam.passages.map((passage) => ({
      id: passage.id,
      title: passage.title,
      paragraphs: paragraphsOf(passage.content),
      groups: passage.groups.map((group) => {
        const numbers = new Map(group.questions.map((q) => [q.id.toLowerCase(), q.number]));
        const shared = group.sharedContent?.replace(PLACEHOLDER_RE, (_, id: string) => {
          const number = numbers.get(id.trim().toLowerCase());
          return number === undefined ? "______" : `(${number}) ______`;
        });
        return {
          id: group.id,
          instruction: group.instructions,
          ...(shared ? { sharedContent: shared } : {}),
          questions: group.questions.map(toQuestion),
        };
      }),
    })),
  };
}

/** Thứ tự câu theo từng passage; dùng cho điều hướng và đếm tiến độ. */
export function questionsOf(exam: ReadingExamModel): ReadingQuestionModel[] {
  return exam.passages.flatMap((passage) => passage.groups.flatMap((group) => group.questions));
}
