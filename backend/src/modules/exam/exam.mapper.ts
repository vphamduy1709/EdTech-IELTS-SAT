import type { Prisma } from "@prisma/client";
import type { DraftQuestion } from "./exam.schema.js";

/** Chuyển đổi giữa wire DTO (API contract v1.1 §6, §7.1) và JSONB của ERD v1 §6. */

const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"];

interface StoredOption {
  id: string;
  key: string;
  text: string;
}

/** Đọc cả cây đề theo thứ tự, kèm đáp án. Chỉ dùng cho Teacher sở hữu đề. */
export const teacherExamInclude = {
  sections: {
    orderBy: { position: "asc" },
    include: {
      groups: {
        orderBy: { position: "asc" },
        include: { questions: { orderBy: { position: "asc" }, include: { key: true } } },
      },
    },
  },
} satisfies Prisma.ExamInclude;

type ExamRow = Prisma.ExamGetPayload<object>;
type ExamTree = Prisma.ExamGetPayload<{ include: typeof teacherExamInclude }>;
type QuestionRow = ExamTree["sections"][number]["groups"][number]["questions"][number];

export function toExamSummary(exam: ExamRow) {
  return {
    examId: exam.id,
    title: exam.title,
    skill: exam.skill === "writing" ? ("WRITING" as const) : ("READING" as const),
    status: exam.status === "published" ? ("PUBLISHED" as const) : ("DRAFT" as const),
    contentLocked: exam.lockedAt !== null,
  };
}

function toTeacherQuestion(q: QuestionRow) {
  const base = { id: q.id, number: q.number };
  switch (q.type) {
    case "mcq_single": {
      const c = q.content as unknown as { stem: string; options: StoredOption[] | null };
      const correct = (q.key?.answer as { correct: string } | undefined)?.correct;
      return {
        ...base,
        type: "MULTIPLE_CHOICE" as const,
        content: c.stem,
        options: c.options?.map((o) => ({ id: o.id, text: o.text })) ?? null,
        correctOptionId: c.options?.find((o) => o.key === correct)?.id ?? null,
      };
    }
    case "tfng": {
      const c = q.content as { statement: string; variant: "TFNG" | "YNNG" | null };
      return {
        ...base,
        type: "TRUE_FALSE_NOT_GIVEN" as const,
        content: c.statement,
        variant: c.variant,
        correctValue: (q.key?.answer as { correct: string } | undefined)?.correct ?? null,
      };
    }
    case "gap_fill": {
      const c = q.content as { text: string; max_words: number | null };
      return {
        ...base,
        type: "GAP_FILL" as const,
        content: c.text,
        wordLimit: c.max_words,
        acceptedAnswers: (q.key?.answer as { accepted: string[] } | undefined)?.accepted ?? [],
      };
    }
    default:
      throw new Error(`Unsupported question type: ${q.type}`);
  }
}

function toTeacherPassage(section: ExamTree["sections"][number]) {
  return {
    id: section.id,
    title: section.title,
    content: section.body,
    groups: section.groups.map((g) => {
      const template = (g.sharedContent as { template?: string } | null)?.template;
      return {
        id: g.id,
        instructions: g.instructions,
        questions: g.questions.map(toTeacherQuestion),
        ...(template !== undefined ? { sharedContent: template } : {}),
      };
    }),
  };
}

export type TeacherPassage = ReturnType<typeof toTeacherPassage>;

/** TeacherReadingExam | TeacherWritingExam. */
export function toTeacherExam(exam: ExamTree) {
  const summary = toExamSummary(exam);
  if (summary.skill === "READING") {
    return { ...summary, skill: "READING" as const, passages: exam.sections.map(toTeacherPassage) };
  }
  const section = exam.sections[0];
  const essay = section.groups[0].questions[0].content as { min_words: number };
  return { ...summary, skill: "WRITING" as const, prompt: section.body, minWords: essay.min_words };
}

export type TeacherExam = ReturnType<typeof toTeacherExam>;

type ReadingDraftQuestion = Exclude<DraftQuestion, { type: "MATCHING_HEADINGS" }>;

interface StoredQuestion {
  type: string;
  content: Prisma.InputJsonObject;
  answer: Prisma.InputJsonObject | null;
}

/** content (Student thấy) tách khỏi answer (question_keys); chưa có đáp án thì answer = null, không tạo dòng key. */
export function toStoredQuestion(q: ReadingDraftQuestion): StoredQuestion {
  switch (q.type) {
    case "MULTIPLE_CHOICE": {
      const options = q.options?.map((o, i) => ({ id: o.id, key: OPTION_KEYS[i], text: o.text })) ?? null;
      const correct = options?.find((o) => o.id === q.correctOptionId)?.key;
      return {
        type: "mcq_single",
        content: { stem: q.content ?? "", options },
        answer: correct ? { correct } : null,
      };
    }
    case "TRUE_FALSE_NOT_GIVEN":
      return {
        type: "tfng",
        content: { statement: q.content ?? "", variant: q.variant ?? null },
        answer: q.correctValue ? { correct: q.correctValue } : null,
      };
    case "GAP_FILL":
      return {
        type: "gap_fill",
        content: { text: q.content ?? "", max_words: q.wordLimit ?? null },
        answer: q.acceptedAnswers?.length ? { accepted: q.acceptedAnswers } : null,
      };
  }
}
