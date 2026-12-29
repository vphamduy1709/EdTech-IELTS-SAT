import type { Prisma } from "@prisma/client";

/** Result reads only need exam metadata/skill; never load keys for API-35. */
export async function loadResultExamMeta(orgId: string, examId: string, tx: Prisma.TransactionClient) {
  const exam = await tx.exam.findFirst({ where: { id: examId, orgId }, select: { skill: true, title: true } });
  if (!exam || (exam.skill !== "reading" && exam.skill !== "writing")) return null;
  return { skill: exam.skill, title: exam.title };
}

export async function loadResultExamSkill(orgId: string, examId: string, tx: Prisma.TransactionClient) {
  const meta = await loadResultExamMeta(orgId, examId, tx);
  return meta ? meta.skill : null;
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
