import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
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
export async function lockOwnedExam(user: AuthUser, examId: string, tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<Array<{ now: Date }>>`
    SELECT now() AS now FROM exams
    WHERE id = ${examId}::uuid AND org_id = ${user.orgId}::uuid AND owner_id = ${user.id}::uuid
    FOR UPDATE`;
  if (rows.length === 0) throw errors.notFound();
  return { exam: await loadOwnedExam(user, examId, tx), now: rows[0].now };
}
