import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";
import { teacherExamInclude } from "./exam.mapper.js";

/** Phạm vi đề của Teacher (exams.owner_id = me); đề đã xóa mềm coi như không tồn tại. */
export function ownedExamWhere(user: AuthUser) {
  return { orgId: user.orgId, ownerId: user.id, deletedAt: null } satisfies Prisma.ExamWhereInput;
}

/** Đọc cả cây đề kèm đáp án; ngoài scope trả 404 để không xác nhận đề có tồn tại (FR-AUTH-03). */
export async function loadOwnedExam(user: AuthUser, examId: string, db: Prisma.TransactionClient) {
  const exam = await db.exam.findFirst({
    where: { id: examId, ...ownedExamWhere(user) },
    include: teacherExamInclude,
  });
  if (!exam) throw errors.notFound();
  return exam;
}

/**
 * Khóa dòng exams tới hết transaction rồi mới đọc, để lưu nháp, xuất bản và giao bài (T-020) không chen nhau.
 * `now` là giờ DB, nguồn giờ duy nhất (API contract v1.1 §2).
 */
async function lockExamRow(user: AuthUser, examId: string, tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<Array<{ now: Date }>>`
    SELECT now() AS now FROM exams
    WHERE id = ${examId}::uuid AND org_id = ${user.orgId}::uuid AND owner_id = ${user.id}::uuid AND deleted_at IS NULL
    FOR UPDATE`;
  if (rows.length === 0) throw errors.notFound();
  return rows[0].now;
}

export async function lockOwnedExam(user: AuthUser, examId: string, tx: Prisma.TransactionClient) {
  const now = await lockExamRow(user, examId, tx);
  return { exam: await loadOwnedExam(user, examId, tx), now };
}

export async function assertOwnedExam(user: AuthUser, examId: string) {
  const exam = await prisma.exam.findFirst({
    where: { id: examId, ...ownedExamWhere(user) },
    select: { id: true },
  });
  if (!exam) throw errors.notFound();
}

/** Dùng cùng khóa với lưu nháp và publish, chỉ lấy summary và số câu. */
export async function lockAssignmentExam(user: AuthUser, examId: string, tx: Prisma.TransactionClient) {
  const now = await lockExamRow(user, examId, tx);
  const exam = await tx.exam.findUniqueOrThrow({
    where: { id: examId },
    select: {
      title: true, skill: true, status: true, lockedAt: true, bandScaleId: true,
      _count: { select: { questions: true } },
    },
  });
  return { ...exam, now, totalQuestions: exam._count.questions };
}

// AC: AC3-US-EXM-05
export function lockAssignedContent(
  examId: string, now: Date, bandScaleId: string | null, tx: Prisma.TransactionClient,
) {
  return tx.exam.update({
    where: { id: examId }, data: { lockedAt: now, bandScaleId }, select: { id: true },
  });
}

/** Assignment đã kiểm tra quyền truy cập trước khi yêu cầu các summary cùng org. */
export function listAssignedExamSummaries(orgId: string, examIds: string[], db: Prisma.TransactionClient) {
  return db.exam.findMany({
    where: { orgId, id: { in: examIds } }, select: { id: true, title: true, skill: true },
  });
}
