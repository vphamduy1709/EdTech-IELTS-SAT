import { z } from "zod";

/** API contract v1.1.1 components: StartInput, ReadingChange, WritingChange, SubmitInput. */

const operationKey = z.string().min(1).max(128);

const changeBase = {
  clientId: z.string().uuid(),
  clientSeq: z.number().int().min(1),
  anchorToken: z.string().min(1).max(2048),
  elapsedMs: z.number().int().min(0),
  questionId: z.string().uuid(),
};

export const readingChangeSchema = z.object({
  ...changeBase,
  value: z.string().nullable(),
  markedForReview: z.boolean(),
}).strict();

export const writingChangeSchema = z.object({ ...changeBase, essay: z.string() }).strict();

export const answerChangeSchema = z.union([readingChangeSchema, writingChangeSchema]);

export const startInputSchema = z.object({ operationKey }).strict();

/** API-29. Contract không đặt minItems/maxItems: batch rỗng hợp lệ (chỉ lấy anchor mới), kích thước chặn bằng body 4 MiB → 413. */
export const syncInputSchema = z.object({
  operationKey,
  changes: z.array(answerChangeSchema),
}).strict();

export const submitInputSchema = z.object({
  operationKey,
  changes: z.array(answerChangeSchema),
  submissionType: z.enum(["MANUAL", "AUTO"]),
}).strict();

export type ReadingChange = z.infer<typeof readingChangeSchema>;
export type WritingChange = z.infer<typeof writingChangeSchema>;
export type AnswerChange = z.infer<typeof answerChangeSchema>;
export type SyncInput = z.infer<typeof syncInputSchema>;
export type SubmitInput = z.infer<typeof submitInputSchema>;
