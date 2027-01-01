import { z } from "zod";
import { errors } from "../../shared/http/errors.js";
import { toDetails } from "../../shared/http/validate.js";

/**
 * Schema Nháp (lỏng) theo API contract v1.1 §6: được thiếu nội dung và đáp án, nhưng field lạ/sai kiểu bị từ chối.
 * Điều kiện chặt khi xuất bản nằm ở exam.publish.ts.
 */

// PostgreSQL không lưu được ký tự NUL. Không trim: passage phải giữ nguyên xuống dòng (BR-EXM-01).
const text = z.string().refine((v) => !v.includes("\u0000"), "Không được chứa ký tự NUL.");
const id = z.guid().transform((v) => v.toLowerCase());
const title = text.trim().min(1).max(255);

const option = z.object({ id, text }).strict();

const multipleChoiceDraft = z
  .object({
    id,
    type: z.literal("MULTIPLE_CHOICE"),
    content: text.optional(),
    options: z.array(option).min(2).max(6).nullish(),
    correctOptionId: id.nullish(),
  })
  .strict();

const truthDraft = z
  .object({
    id,
    type: z.literal("TRUE_FALSE_NOT_GIVEN"),
    content: text.optional(),
    variant: z.enum(["TFNG", "YNNG"]).nullish(),
    correctValue: z.enum(["TRUE", "FALSE", "YES", "NO", "NOT_GIVEN"]).nullish(),
  })
  .strict();

const gapFillDraft = z
  .object({
    id,
    type: z.literal("GAP_FILL"),
    content: text.optional(),
    wordLimit: z.number().int().min(1).nullish(),
    acceptedAnswers: z.array(text).optional(),
  })
  .strict();

// Nhận dạng được trên wire nhưng chưa bật (FR-EXM-06 SHOULD): service trả QUESTION_TYPE_DISABLED.
const matchingHeadingsDraft = z
  .object({
    id,
    type: z.literal("MATCHING_HEADINGS"),
    content: text.optional(),
    correctHeadingId: id.nullish(),
  })
  .strict();

const draftGroup = z
  .object({
    id,
    instructions: text.optional(),
    questions: z.array(
      z.discriminatedUnion("type", [multipleChoiceDraft, truthDraft, gapFillDraft, matchingHeadingsDraft]),
    ),
    headingOptions: z.array(option).optional(),
    sharedContent: text.optional(),
  })
  .strict();

const draftPassage = z
  .object({ id, title: text.optional(), content: text.optional(), groups: z.array(draftGroup) })
  .strict();

export const DEFAULT_MIN_WORDS = 250; // FR-EXM-03, BR-EXM-05

// AC: AC2-US-EXM-01
export const draftReadingSchema = z.object({ passages: z.array(draftPassage).max(3) }).strict();
// AC: AC3-US-EXM-04
export const draftWritingSchema = z
  .object({ prompt: text, minWords: z.number().int().min(1).default(DEFAULT_MIN_WORDS) })
  .strict();

export const createExamSchema = z.object({ title, skill: z.enum(["READING", "WRITING"]) }).strict();
export const titleSchema = z.object({ title }).strict();
export const examStatusQuery = z.object({ status: z.enum(["DRAFT", "PUBLISHED"]).optional() });

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type DraftReading = z.infer<typeof draftReadingSchema>;
export type DraftWriting = z.infer<typeof draftWritingSchema>;
export type DraftQuestion = DraftReading["passages"][number]["groups"][number]["questions"][number];
export type SaveExamDraftInput = DraftReading | DraftWriting;

/** Chọn nhánh oneOf theo field có mặt, để details trỏ đúng ô lỗi thay vì lỗi union chung. */
export function parseDraft(body: unknown): SaveExamDraftInput {
  const isReading = typeof body === "object" && body !== null && "passages" in body;
  const parsed = (isReading ? draftReadingSchema : draftWritingSchema).safeParse(body);
  if (!parsed.success) throw errors.validation(toDetails(parsed.error));
  return parsed.data;
}
