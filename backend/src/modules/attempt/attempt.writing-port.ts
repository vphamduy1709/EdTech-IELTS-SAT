import type { Prisma } from "@prisma/client";
import { AppError, errors } from "../../shared/http/errors.js";
import { ownedAssignmentExam } from "../assignment/assignment.attempt-port.js";
import type { AuthUser } from "../auth/auth.types.js";
import { loadStudentExam } from "../exam/exam.student-view.js";

type Tx = Prisma.TransactionClient;

export async function assertWritingOwner(user: AuthUser, attemptId: string, db: Tx) {
  if (user.role !== "teacher") throw errors.forbidden();
  const attempt = await db.attempt.findFirst({
    where: { id: attemptId, orgId: user.orgId }, select: { assignmentId: true, status: true },
  });
  if (!attempt) throw errors.notFound();
  const examId = await ownedAssignmentExam(user, attempt.assignmentId, db);
  if (!examId) throw errors.notFound();
  return { examId, status: attempt.status };
}

/** Serialize grade writes on the attempt, even when there is no grade yet. */
export async function loadWritingSubmission(user: AuthUser, attemptId: string, tx: Tx, lock: boolean) {
  if (lock) {
    await tx.$queryRaw`SELECT id FROM attempts WHERE id = ${attemptId}::uuid AND org_id = ${user.orgId}::uuid FOR UPDATE`;
  }
  const { examId, status } = await assertWritingOwner(user, attemptId, tx);
  const view = await loadStudentExam(user.orgId, examId, tx);
  if (!view) throw errors.notFound();
  if (view.exam.skill !== "WRITING") throw new AppError(422, "WRONG_EXAM_SKILL", "Đề không phải Writing.");
  if (status !== "submitted") throw new AppError(409, "ATTEMPT_NOT_SUBMITTED", "Bài chưa nộp.");
  const questionId = view.exam.essayQuestionId;
  const answer = await tx.attemptAnswer.findUnique({
    where: { attemptId_questionId: { attemptId, questionId } }, select: { response: true },
  });
  // T-027 essayToStored freezes text and word_count. A blank submission may have no answer row.
  const response = answer?.response as { text: string; word_count: number } | undefined;
  return { questionId, essay: response?.text ?? "", wordCount: response?.word_count ?? 0 };
}

export function recordWritingBand(tx: Tx, attemptId: string, band: number) {
  return tx.attempt.update({
    where: { id: attemptId, status: "submitted", resultStatus: "pending" },
    data: { band, resultStatus: "graded" },
  });
}
