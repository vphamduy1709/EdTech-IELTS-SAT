import type { Prisma } from "@prisma/client";
import { readingGrader } from "../grading/reading-grade.service.js";
import { type AttemptClock, dbClock } from "./attempt.clock.js";

/**
 * H2 (specs/008-grading-results T005–T008, Khánh): chấm Reading trong cùng transaction nộp bài.
 * Cài đặt: grading/reading-grade.service.ts (T-030, PR #37). Hàm phải ghi attempt_answers.is_correct/score và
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
  /** null: nộp Reading trả 503 và job bỏ qua bài Reading. Mặc định dùng hàm chấm H2 của GradingManagement (T-030). */
  readingGrader: ReadingGraderPort | null;
}

export const defaultAttemptDeps: AttemptDeps = { clock: dbClock, readingGrader };

export function withDefaults(deps: Partial<AttemptDeps> = {}): AttemptDeps {
  return { ...defaultAttemptDeps, ...deps };
}
