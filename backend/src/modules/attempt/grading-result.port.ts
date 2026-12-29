import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";

/** GradingManagement read port: scope Attempt by organization and owner before any result reads. */
export function loadOwnedResultAttempt(user: AuthUser, attemptId: string, tx: Prisma.TransactionClient) {
  return tx.attempt.findFirst({
    where: { id: attemptId, orgId: user.orgId, studentId: user.id },
    select: {
      id: true, assignmentId: true, status: true, resultStatus: true,
      rawScore: true, maxScore: true, band: true, startedAt: true, submittedAt: true,
    },
  });
}

/** Call only after API-36's server-time release gate has passed. */
export function loadReviewAnswerRows(attemptId: string, tx: Prisma.TransactionClient) {
  return tx.attemptAnswer.findMany({
    where: { attemptId },
    select: { questionId: true, response: true, isCorrect: true },
  });
}
