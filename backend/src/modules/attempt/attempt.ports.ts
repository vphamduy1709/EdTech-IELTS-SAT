import type { Prisma } from "@prisma/client";
import { type AttemptClock, dbClock } from "./attempt.clock.js";

/**
 * H2 (specs/008-grading-results T005–T008, Khánh): chấm Reading trong cùng transaction nộp bài.
 * Bản ký hiệu tạm, cần chốt ở H0. Hàm phải ghi attempt_answers.is_correct/score và
 * attempts.raw_score/max_score/band/result_status = 'graded', rồi trả tóm tắt cho ReadingResult.
 */
export interface ReadingGraderPort {
  gradeSubmittedReading(
    input: { attemptId: string; orgId: string; examId: string },
    db: Prisma.TransactionClient,
  ): Promise<{ rawCorrect: number; totalQuestions: number; band: number }>;
}

export interface AttemptDeps {
  clock: AttemptClock;
  /** null tới khi có H2: nộp Reading trả 503 và job tự đóng bỏ qua bài Reading (quyết định 10/12/2026). */
  readingGrader: ReadingGraderPort | null;
}

export const defaultAttemptDeps: AttemptDeps = { clock: dbClock, readingGrader: null };

export function withDefaults(deps: Partial<AttemptDeps> = {}): AttemptDeps {
  return { ...defaultAttemptDeps, ...deps };
}
