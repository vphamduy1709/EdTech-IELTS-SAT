import type { Prisma } from "@prisma/client";
import type { ErrorDetail } from "../../shared/http/errors.js";
import { toStoredQuestion } from "./exam.mapper.js";
import type { DraftQuestion, DraftReading } from "./exam.schema.js";

/** Hàm thuần cho cây đề Reading: kiểm tra quan hệ trong cây và đánh số câu. */

const VARIANT_VALUES = { TFNG: ["TRUE", "FALSE", "NOT_GIVEN"], YNNG: ["YES", "NO", "NOT_GIVEN"] };

const invalid = (path: string, message: string): ErrorDetail => ({ path, code: "INVALID", message });

function duplicates(nodes: Array<{ id: string; path: string }>): ErrorDetail[] {
  const seen = new Set<string>();
  return nodes.flatMap(({ id, path }) => {
    if (seen.has(id)) return [invalid(`${path}/id`, "ID bị trùng trong đề.")];
    seen.add(id);
    return [];
  });
}

/** Danh sách node kèm JSON Pointer, theo đúng thứ tự hiển thị. */
export function indexNodes(draft: DraftReading) {
  const passages = draft.passages.map((node, i) => ({ id: node.id, path: `/passages/${i}`, node }));
  const groups = passages.flatMap((p) =>
    p.node.groups.map((node, i) => ({ id: node.id, path: `${p.path}/groups/${i}`, node })),
  );
  const questions = groups.flatMap((g) =>
    g.node.questions.map((node, i) => ({ id: node.id, path: `${g.path}/questions/${i}`, node })),
  );
  return { passages, groups, questions };
}

/** Dạng câu chưa bật (FR-EXM-06): trả vị trí để báo QUESTION_TYPE_DISABLED. */
export function findDisabledTypes(draft: DraftReading): ErrorDetail[] {
  const { groups, questions } = indexNodes(draft);
  const paths = [
    ...questions.filter((q) => q.node.type === "MATCHING_HEADINGS").map((q) => `${q.path}/type`),
    ...groups.filter((g) => g.node.headingOptions?.length).map((g) => `${g.path}/headingOptions`),
  ];
  return paths.map((path) => ({
    path,
    code: "QUESTION_TYPE_DISABLED",
    message: "Dạng câu Matching Headings chưa được bật.",
  }));
}

function checkAnswer(q: DraftQuestion, path: string): ErrorDetail[] {
  if (q.type === "MULTIPLE_CHOICE") {
    const options = q.options ?? [];
    const details = duplicates(options.map((o, i) => ({ id: o.id, path: `${path}/options/${i}` })));
    if (q.correctOptionId && !options.some((o) => o.id === q.correctOptionId)) {
      details.push(invalid(`${path}/correctOptionId`, "Đáp án không thuộc các lựa chọn của câu."));
    }
    return details;
  }
  if (q.type === "TRUE_FALSE_NOT_GIVEN" && q.variant && q.correctValue) {
    if (!VARIANT_VALUES[q.variant].includes(q.correctValue)) {
      return [invalid(`${path}/correctValue`, `Đáp án không hợp lệ với biến thể ${q.variant}.`)];
    }
  }
  return [];
}

/** Lỗi quan hệ trong cây nháp → 422 INVALID_DRAFT. Thiếu dữ liệu không phải lỗi ở bước này (BR-EXM-06). */
export function findTreeErrors(draft: DraftReading): ErrorDetail[] {
  const { passages, groups, questions } = indexNodes(draft);
  return [
    ...duplicates(passages),
    ...duplicates(groups),
    ...duplicates(questions),
    ...questions.flatMap((q) => checkAnswer(q.node, q.path)),
  ];
}

/** Dựng các dòng DB: position theo thứ tự mảng, number liên tục 1..N toàn đề (FR-EXM-05, BR-EXM-02). */
// AC: AC1-US-EXM-01, AC1-US-EXM-03
export function buildReadingRows(examId: string, draft: DraftReading) {
  const sections: Prisma.ExamSectionCreateManyInput[] = [];
  const groups: Prisma.QuestionGroupCreateManyInput[] = [];
  const questions: Prisma.QuestionCreateManyInput[] = [];
  const keys: Prisma.QuestionKeyCreateManyInput[] = [];

  draft.passages.forEach((p, pi) => {
    sections.push({
      id: p.id,
      examId,
      kind: "reading_passage",
      position: pi + 1,
      title: p.title ?? "",
      body: p.content ?? "",
    });
    p.groups.forEach((g, gi) => {
      groups.push({
        id: g.id,
        sectionId: p.id,
        position: gi + 1,
        instructions: g.instructions ?? "",
        ...(g.sharedContent !== undefined ? { sharedContent: { template: g.sharedContent } } : {}),
      });
      g.questions.forEach((q, qi) => {
        if (q.type === "MATCHING_HEADINGS") return; // đã bị chặn bởi findDisabledTypes
        const { type, content, answer } = toStoredQuestion(q);
        questions.push({
          id: q.id,
          examId,
          groupId: g.id,
          position: qi + 1,
          number: questions.length + 1,
          type,
          content,
        });
        if (answer) keys.push({ questionId: q.id, answer });
      });
    });
  });
  return { sections, groups, questions, keys };
}
