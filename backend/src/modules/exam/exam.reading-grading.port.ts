import type { Prisma } from "@prisma/client";

/**
 * ExamManagement → GradingManagement only. Return the locked Reading key snapshot;
 * never use this port for a Student DTO. Caller checks the scoped assignment first.
 */
export function loadLockedReadingGradingExam(orgId: string, examId: string, tx: Prisma.TransactionClient) {
  return tx.exam.findFirst({
    where: { id: examId, orgId, skill: "reading", status: "published", lockedAt: { not: null } },
    select: {
      bandScaleId: true,
      questions: {
        orderBy: [{ number: "asc" }, { id: "asc" }],
        select: { id: true, type: true, content: true, key: { select: { answer: true } } },
      },
    },
  });
}
