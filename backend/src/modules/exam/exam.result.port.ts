import type { Prisma } from "@prisma/client";

/** Result reads only need the skill; never load keys for API-35. */
export async function loadResultExamSkill(orgId: string, examId: string, tx: Prisma.TransactionClient) {
  const exam = await tx.exam.findFirst({ where: { id: examId, orgId }, select: { skill: true } });
  return exam?.skill === "reading" || exam?.skill === "writing" ? exam.skill : null;
}

/** Key-bearing port. GradingService must call it only after owner and DB-time checks. */
export function loadReleasedReadingQuestions(orgId: string, examId: string, tx: Prisma.TransactionClient) {
  return tx.exam.findFirst({
    where: { id: examId, orgId, skill: "reading", status: "published", lockedAt: { not: null } },
    select: { questions: {
      orderBy: [{ number: "asc" }, { id: "asc" }],
      select: { id: true, number: true, type: true, content: true, key: { select: { answer: true } } },
    } },
  });
}
