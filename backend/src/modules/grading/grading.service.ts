import type { Prisma } from "@prisma/client";
import { writeAudit } from "../../shared/audit.js";
import { prisma } from "../../shared/db/prisma.js";
import { AppError } from "../../shared/http/errors.js";
import { runIdempotent } from "../../shared/http/idempotency.js";
import { dbClock } from "../attempt/attempt.clock.js";
import { assertWritingOwner, loadWritingSubmission, recordWritingBand } from "../attempt/attempt.writing-port.js";
import type { AuthUser } from "../auth/auth.types.js";
import { criteria, parseRubric, writingBand } from "./writing-band.js";

// specs/008-grading-results/data-model.md §Grade/GradeItem: one grade per attempt and essay.
// AC: AC2-US-GRD-03
export function getWritingWork(user: AuthUser, attemptId: string) {
  return prisma.$transaction(async tx => {
    const { questionId, prompt, minWords, essay, wordCount } = await loadWritingSubmission(user, attemptId, tx, false);
    const grade = await tx.grade.findUnique({
      where: { attemptId_questionId: { attemptId, questionId } }, include: { items: true },
    });
    const items = criteria.flatMap(criterion => {
      const item = grade?.items.find(i => i.criterion === criterion);
      return item ? [{ criterion, score: item.band === null ? null : Number(item.band), comment: item.comment ?? "" }] : [];
    });
    return {
      attemptId, prompt, minWords, essay, wordCount, gradeStatus: grade?.status.toUpperCase() ?? null, criteria: items,
      overallBand: grade?.overallBand == null ? null : Number(grade.overallBand),
    };
  }, { isolationLevel: "RepeatableRead" });
}

// AC: AC1-US-GRD-03, AC1-US-GRD-04, AC3-US-GRD-04
async function saveGrade(
  tx: Prisma.TransactionClient, user: AuthUser, attemptId: string, body: unknown, publish: boolean,
) {
  const scores = parseRubric(body, publish);
  const overallBand = writingBand(scores.map(s => s.score));
  const { questionId } = await loadWritingSubmission(user, attemptId, tx, true);
  const where = { attemptId_questionId: { attemptId, questionId } };
  const previous = await tx.grade.findUnique({ where });
  if (previous?.status === "published") {
    throw new AppError(409, "GRADE_ALREADY_PUBLISHED", "Điểm đã công bố.");
  }
  const data = {
    graderId: user.id, overallBand, status: publish ? "published" : "draft",
    publishedAt: publish ? await dbClock.now(tx) : null,
  };
  const grade = previous
    ? await tx.grade.update({ where, data: { ...data, version: { increment: 1 } } })
    : await tx.grade.create({ data: { ...data, attemptId, questionId } });
  await tx.gradeItem.deleteMany({ where: { gradeId: grade.id } });
  if (scores.length) {
    await tx.gradeItem.createMany({
      data: scores.map(({ criterion, score, comment }) => ({ gradeId: grade.id, criterion, band: score, comment })),
    });
  }
  if (publish) {
    if (overallBand === null) throw new AppError(422, "INVALID_RUBRIC", "Cần đủ bốn điểm.");
    await recordWritingBand(tx, attemptId, overallBand);
    await writeAudit(tx, {
      orgId: user.orgId, actorId: user.id, action: "WRITING_GRADE_PUBLISHED",
      entityType: "grade", entityId: grade.id, diff: { attemptId, overallBand },
    });
  }
  return {
    id: grade.id, attemptId, graderId: grade.graderId, status: grade.status.toUpperCase(),
    criteria: scores, overallBand, updatedAt: grade.updatedAt.toISOString(), publishedAt: grade.publishedAt?.toISOString() ?? null,
  };
}

export function saveWritingDraft(user: AuthUser, attemptId: string, body: unknown) {
  return prisma.$transaction(tx => saveGrade(tx, user, attemptId, body, false));
}

export async function publishWritingGrade(user: AuthUser, attemptId: string, body: unknown, key: string) {
  await assertWritingOwner(user, attemptId, prisma);
  return runIdempotent({ user, operation: "API-34", resource: attemptId, key, payload: body },
    async tx => ({ status: 200, body: { data: await saveGrade(tx, user, attemptId, body, true) } }));
}
