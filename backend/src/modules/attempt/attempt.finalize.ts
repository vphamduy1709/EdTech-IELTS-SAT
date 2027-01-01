import type { Attempt, Prisma } from "@prisma/client";
import { errors } from "../../shared/http/errors.js";
import { type SubmitSource, studentResult } from "./attempt.mapper.js";
import type { ReadingGraderPort } from "./attempt.ports.js";

/**
 * Đóng Attempt đúng một lần (BR-TAKE-06, FR-TAKE-09, SEQ-13/14). Caller giữ khóa FOR UPDATE và đã
 * kiểm status = in_progress. Reading chấm qua ReadingGraderPort trong cùng transaction; Writing để pending.
 */
export function assertCanFinalize(skill: "reading" | "writing", grader: ReadingGraderPort | null) {
  if (skill === "reading" && !grader) {
    throw errors.serviceUnavailable("Chức năng chấm Reading chưa sẵn sàng, chưa thể nộp bài Reading.");
  }
}

// AC: AC2-US-TAKE-07, AC1-US-TAKE-08
export async function finalizeAttempt(
  attempt: Attempt,
  opts: { source: SubmitSource; now: Date; skill: "reading" | "writing"; examId: string; grader: ReadingGraderPort | null },
  tx: Prisma.TransactionClient,
) {
  assertCanFinalize(opts.skill, opts.grader);
  await tx.attempt.update({
    where: { id: attempt.id },
    data: { status: "submitted", submittedAt: opts.now, submitSource: opts.source },
  });
  if (opts.skill === "reading" && opts.grader) {
    const graded = await opts.grader.gradeSubmittedReading(
      { attemptId: attempt.id, orgId: attempt.orgId, examId: opts.examId }, tx,
    );
    return {
      attemptId: attempt.id, skill: "READING" as const, status: "GRADED" as const,
      rawCorrect: graded.rawCorrect, totalQuestions: graded.totalQuestions, band: graded.band,
    };
  }
  return studentResult(attempt, "writing");
}
