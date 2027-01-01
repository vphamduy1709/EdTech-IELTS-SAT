import type { ErrorDetail } from "../../shared/http/errors.js";
import type { TeacherExam, TeacherPassage } from "./exam.mapper.js";

/**
 * Kiểm tra chặt trước khi xuất bản (FR-EXM-04, BR-EXM-04, BR-EXM-06, ASM-04).
 * Trả mọi lỗi theo thứ tự trong đề; path là JSON Pointer trên TeacherExam để UI đánh dấu và cuộn tới.
 */

type Group = TeacherPassage["groups"][number];
type Question = Group["questions"][number];

const BLANK_RE = /_{3,}/g;
const PLACEHOLDER_RE = /\{\{q:([^}]*)\}\}/g;

const isBlank = (value: string) => value.trim() === "";
const countWords = (value: string) => value.trim().split(/\s+/).length;

function placeholderIds(group: Group): string[] {
  return [...(group.sharedContent ?? "").matchAll(PLACEHOLDER_RE)].map((m) => m[1].trim().toLowerCase());
}

function checkQuestion(q: Question, path: string, placeholders: string[]): ErrorDetail[] {
  const details: ErrorDetail[] = [];
  const add = (field: string, code: "REQUIRED" | "INVALID", message: string) =>
    details.push({ path: `${path}/${field}`, code, message: `Câu ${q.number}: ${message}` });

  if (q.type === "GAP_FILL") {
    // Mỗi câu đúng một chỗ trống: ___ trong câu, hoặc placeholder trong sharedContent cùng nhóm.
    const blanks = (q.content.match(BLANK_RE) ?? []).length + placeholders.filter((id) => id === q.id).length;
    if (blanks !== 1) add("content", "INVALID", "cần đúng một chỗ trống ___.");
    if (q.wordLimit === null) add("wordLimit", "REQUIRED", "thiếu giới hạn số từ.");
    if (q.acceptedAnswers.length === 0) add("acceptedAnswers", "REQUIRED", "thiếu đáp án được chấp nhận.");
    q.acceptedAnswers.forEach((answer, i) => {
      if (isBlank(answer)) {
        add(`acceptedAnswers/${i}`, "REQUIRED", "đáp án không được rỗng.");
      } else if (q.wordLimit !== null && countWords(answer) > q.wordLimit) {
        // Đáp án dài hơn giới hạn sẽ luôn bị chấm sai (BR-GRD-01).
        add(`acceptedAnswers/${i}`, "INVALID", "đáp án vượt giới hạn số từ.");
      }
    });
    return details;
  }

  if (isBlank(q.content)) add("content", "REQUIRED", "thiếu nội dung câu hỏi.");
  if (q.type === "MULTIPLE_CHOICE") {
    if (q.options === null) add("options", "REQUIRED", "cần 2–6 lựa chọn.");
    q.options?.forEach((o, i) => {
      if (isBlank(o.text)) add(`options/${i}/text`, "REQUIRED", "lựa chọn không được rỗng.");
    });
    if (q.correctOptionId === null) add("correctOptionId", "REQUIRED", "thiếu đáp án đúng.");
  } else {
    if (q.variant === null) add("variant", "REQUIRED", "chưa chọn biến thể TFNG hoặc YNNG.");
    if (q.correctValue === null) add("correctValue", "REQUIRED", "thiếu đáp án đúng.");
  }
  return details;
}

function checkGroup(group: Group, path: string): ErrorDetail[] {
  const details: ErrorDetail[] = [];
  if (isBlank(group.instructions)) {
    details.push({ path: `${path}/instructions`, code: "REQUIRED", message: "Nhóm câu thiếu hướng dẫn." });
  }
  const placeholders = placeholderIds(group);
  const gapFillIds = new Set(group.questions.filter((q) => q.type === "GAP_FILL").map((q) => q.id));
  if (placeholders.some((id) => !gapFillIds.has(id))) {
    details.push({
      path: `${path}/sharedContent`,
      code: "INVALID",
      message: "Chỗ trống trong nội dung chung phải trỏ tới câu Điền từ cùng nhóm.",
    });
  }
  if (group.questions.length === 0) {
    details.push({ path: `${path}/questions`, code: "REQUIRED", message: "Nhóm câu cần ít nhất 1 câu hỏi." });
  }
  group.questions.forEach((q, i) => details.push(...checkQuestion(q, `${path}/questions/${i}`, placeholders)));
  return details;
}

// AC: AC1-US-EXM-05, AC2-US-EXM-04
export function findPublishErrors(exam: TeacherExam): ErrorDetail[] {
  if (exam.skill === "WRITING") {
    return isBlank(exam.prompt) ? [{ path: "/prompt", code: "REQUIRED", message: "Đề bài không được rỗng." }] : [];
  }
  if (exam.passages.length === 0) {
    return [{ path: "/passages", code: "REQUIRED", message: "Đề Reading cần 1–3 passage." }];
  }
  return exam.passages.flatMap((p, i) => {
    const path = `/passages/${i}`;
    const details: ErrorDetail[] = [];
    if (isBlank(p.title)) details.push({ path: `${path}/title`, code: "REQUIRED", message: "Passage thiếu tiêu đề." });
    if (isBlank(p.content)) {
      details.push({ path: `${path}/content`, code: "REQUIRED", message: "Passage thiếu nội dung." });
    }
    if (p.groups.length === 0) {
      details.push({ path: `${path}/groups`, code: "REQUIRED", message: "Passage cần ít nhất 1 nhóm câu." });
    }
    p.groups.forEach((g, gi) => details.push(...checkGroup(g, `${path}/groups/${gi}`)));
    return details;
  });
}
