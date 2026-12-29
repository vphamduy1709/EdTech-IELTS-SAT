import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { loadOwnedClass, lockStudentClass } from "../classroom/classroom.policy.js";

/**
 * Port AssignmentManagement → AttemptManagement (API contract v1.1.1 §7.4, SEQ-11/14).
 * AttemptManagement không đọc bảng assignments/classes trực tiếp.
 */

export interface StudentAssignmentAccess {
  id: string;
  orgId: string;
  classId: string;
  className: string;
  targetBand: number | null;
  examId: string;
  opensAt: Date;
  dueAt: Date;
  durationMinutes: number;
  classActive: boolean;
}

/**
 * Assignment còn hiệu lực mà Student đang ghi danh trong lớp; khóa lớp FOR SHARE trong transaction gọi.
 * Ngoài scope trả null để caller trả 404, không xác nhận Assignment tồn tại.
 */
export async function loadStudentAssignmentAccess(
  user: AuthUser, assignmentId: string, tx: Prisma.TransactionClient,
): Promise<StudentAssignmentAccess | null> {
  const row = await tx.assignment.findFirst({
    where: { id: assignmentId, orgId: user.orgId, status: "active" },
    select: { id: true, orgId: true, classId: true, examId: true, opensAt: true, dueAt: true, durationMinutes: true },
  });
  if (!row) return null;
  const cls = await lockStudentClass(user, row.classId, tx);
  return cls ? { ...row, className: cls.name, targetBand: cls.targetBand, classActive: cls.active } : null;
}

/** Job tự đóng bài: đề của Assignment (không cần quyền người dùng). */
export function findAssignmentExam(assignmentId: string, db: Prisma.TransactionClient) {
  return db.assignment.findUnique({ where: { id: assignmentId }, select: { examId: true, orgId: true } });
}

/** ClassManagement hỏi Attempt đang mở theo lớp: danh sách Assignment của lớp. */
export async function listClassAssignmentIds(classId: string, db: Prisma.TransactionClient) {
  const rows = await db.assignment.findMany({ where: { classId }, select: { id: true } });
  return rows.map(({ id }) => id);
}

/** Only the class owner can grade an assignment, including after its deadline. */
export async function ownedAssignmentExam(user: AuthUser, assignmentId: string, tx: Prisma.TransactionClient) {
  const row = await tx.assignment.findFirst({
    where: { id: assignmentId, orgId: user.orgId }, select: { classId: true, examId: true },
  });
  if (!row) return null;
  await loadOwnedClass(user, row.classId, tx);
  return row.examId;
}
