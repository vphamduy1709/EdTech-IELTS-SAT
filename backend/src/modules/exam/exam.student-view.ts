import type { Prisma } from "@prisma/client";

/**
 * Port cho AttemptManagement (API-28/31): đề an toàn cho Student và mô tả câu hỏi để kiểm đáp án.
 * Không JOIN question_keys và chỉ chọn các cột được phép (BR-TAKE-07, NFR-SEC-02, API contract §7.1).
 */

interface StoredOption {
  id: string;
  key: string;
  text: string;
}

/** Đủ để kiểm và chuyển đáp án wire ↔ JSONB, không chứa đáp án đúng. */
export type QuestionSpec =
  | { kind: "mcq"; options: Array<{ id: string; key: string }> }
  | { kind: "tfng"; variant: "TFNG" | "YNNG" }
  | { kind: "gap_fill"; wordLimit: number }
  | { kind: "essay"; minWords: number };

const studentExamSelect = {
  id: true,
  title: true,
  skill: true,
  bandScaleId: true,
  sections: {
    orderBy: { position: "asc" },
    select: {
      id: true,
      title: true,
      body: true,
      groups: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          instructions: true,
          sharedContent: true,
          questions: {
            orderBy: { position: "asc" },
            select: { id: true, number: true, type: true, content: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ExamSelect;

type ExamRow = Prisma.ExamGetPayload<{ select: typeof studentExamSelect }>;
type QuestionRow = ExamRow["sections"][number]["groups"][number]["questions"][number];

function toSafeQuestion(q: QuestionRow, specs: Map<string, QuestionSpec>) {
  const base = { id: q.id, number: q.number };
  switch (q.type) {
    case "mcq_single": {
      const c = q.content as unknown as { stem: string; options: StoredOption[] | null };
      const options = c.options ?? [];
      specs.set(q.id, { kind: "mcq", options: options.map(({ id, key }) => ({ id, key })) });
      return {
        ...base,
        type: "MULTIPLE_CHOICE" as const,
        content: c.stem,
        options: options.map(({ id, text }) => ({ id, text })),
      };
    }
    case "tfng": {
      const c = q.content as { statement: string; variant: "TFNG" | "YNNG" | null };
      const variant = c.variant ?? "TFNG";
      specs.set(q.id, { kind: "tfng", variant });
      return { ...base, type: "TRUE_FALSE_NOT_GIVEN" as const, content: c.statement, variant };
    }
    case "gap_fill": {
      const c = q.content as { text: string; max_words: number | null };
      // Đề đã xuất bản luôn có max_words (exam.publish.ts); 1 chỉ là giá trị an toàn cho schema GapFillSafe.
      const wordLimit = c.max_words ?? 1;
      specs.set(q.id, { kind: "gap_fill", wordLimit });
      return { ...base, type: "GAP_FILL" as const, content: c.text, wordLimit };
    }
    default:
      throw new Error(`Unsupported question type for student view: ${q.type}`);
  }
}

function toSafeExam(exam: ExamRow, specs: Map<string, QuestionSpec>) {
  if (exam.skill === "writing") {
    const section = exam.sections[0];
    const essay = section.groups[0].questions[0];
    const minWords = (essay.content as { min_words: number }).min_words;
    specs.set(essay.id, { kind: "essay", minWords });
    return {
      examId: exam.id,
      title: exam.title,
      skill: "WRITING" as const,
      prompt: section.body,
      minWords,
      essayQuestionId: essay.id,
    };
  }
  return {
    examId: exam.id,
    title: exam.title,
    skill: "READING" as const,
    passages: exam.sections.map((section) => ({
      id: section.id,
      title: section.title,
      content: section.body,
      groups: section.groups.map((g) => {
        const template = (g.sharedContent as { template?: string } | null)?.template;
        return {
          id: g.id,
          instructions: g.instructions,
          questions: g.questions.map((q) => toSafeQuestion(q, specs)),
          ...(template !== undefined ? { sharedContent: template } : {}),
        };
      }),
    })),
  };
}

export type SafeExamDto = ReturnType<typeof toSafeExam>;

export interface StudentExamView {
  exam: SafeExamDto;
  skill: "reading" | "writing";
  questions: Map<string, QuestionSpec>;
}

/** AttemptManagement đã kiểm quyền với Assignment trước khi gọi; examId lấy từ Assignment cùng org. */
// AC: AC1-US-TAKE-01, AC2-US-GRD-02
export async function loadStudentExam(
  orgId: string, examId: string, db: Prisma.TransactionClient,
): Promise<StudentExamView | null> {
  const exam = await db.exam.findFirst({ where: { id: examId, orgId }, select: studentExamSelect });
  if (!exam) return null;
  const questions = new Map<string, QuestionSpec>();
  const dto = toSafeExam(exam, questions);
  return { exam: dto, skill: exam.skill === "writing" ? "writing" : "reading", questions };
}

/** Kỹ năng của đề, cho job tự đóng bài chọn cách chấm. */
export async function findExamSkill(examId: string, db: Prisma.TransactionClient) {
  const exam = await db.exam.findUnique({ where: { id: examId }, select: { skill: true } });
  return exam ? (exam.skill === "writing" ? "writing" as const : "reading" as const) : null;
}
