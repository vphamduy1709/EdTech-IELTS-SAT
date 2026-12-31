import type { Prisma } from "@prisma/client";
import type { QuestionSpec } from "../exam/exam.student-view.js";

/**
 * Chuyển đáp án giữa wire (API contract v1.1.1 ReadingChange/WritingChange, AnswerSnapshot)
 * và attempt_answers.response (database-design.md §7): {"choice": "B"}, {"choice": "NOT_GIVEN"},
 * {"text": "bridge"}, {"text": "<bài luận>", "word_count": 263}. Xóa đáp án lưu {"choice": null} / {"text": null}.
 */

export type StoredResponse = Prisma.JsonObject;

const TRUTH_VALUES = {
  TFNG: ["TRUE", "FALSE", "NOT_GIVEN"],
  YNNG: ["YES", "NO", "NOT_GIVEN"],
} as const;

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
}

/** null khi giá trị không hợp lệ với câu hỏi (REJECTED INVALID_ANSWER). */
export function readingToStored(spec: QuestionSpec, value: string | null): StoredResponse | null {
  switch (spec.kind) {
    case "mcq": {
      if (value === null) return { choice: null };
      const option = spec.options.find(({ id }) => id === value);
      return option ? { choice: option.key } : null;
    }
    case "tfng":
      if (value === null) return { choice: null };
      return (TRUTH_VALUES[spec.variant] as readonly string[]).includes(value) ? { choice: value } : null;
    case "gap_fill":
      // Vượt giới hạn số từ vẫn lưu, khi chấm sẽ tính sai (BR-GRD-01).
      return { text: value };
    case "essay":
      return null;
  }
}

/** Bài luận chuẩn hóa xuống dòng CRLF → LF trước khi lưu để so sánh và đếm từ ổn định giữa thiết bị. */
// AC: AC4-US-TAKE-07
export function essayToStored(essay: string): StoredResponse {
  const text = essay.replace(/\r\n?/g, "\n");
  return { text, word_count: countWords(text) };
}

/** Giá trị trên wire của một response đã lưu (option UUID cho MCQ). */
export function storedToWire(spec: QuestionSpec | undefined, response: Prisma.JsonValue): string | null {
  const r = (response ?? {}) as { choice?: string | null; text?: string | null };
  if (!spec) return null;
  switch (spec.kind) {
    case "mcq":
      return spec.options.find(({ key }) => key === r.choice)?.id ?? null;
    case "tfng":
      return r.choice ?? null;
    case "gap_fill":
    case "essay":
      return r.text ?? null;
  }
}

/** So sánh payload đã chuẩn hóa để phân biệt DUPLICATE và TIMESTAMP_CONFLICT. */
export function sameAnswer(
  a: { response: Prisma.JsonValue; flagged: boolean },
  b: { response: Prisma.JsonValue; flagged: boolean },
): boolean {
  const pick = (r: Prisma.JsonValue) => {
    const o = (r ?? {}) as { choice?: unknown; text?: unknown };
    return JSON.stringify([o.choice ?? null, o.text ?? null]);
  };
  return a.flagged === b.flagged && pick(a.response) === pick(b.response);
}
