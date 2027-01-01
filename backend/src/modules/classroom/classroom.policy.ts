import type { Class, Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Một nơi duy nhất quyết định ai được xem/sửa lớp (database-design.md §2).
 * Ngoài scope trả 404 để không xác nhận lớp có tồn tại (API contract v1.1 §2).
 */

/** Teacher sở hữu lớp này (classes.owner_id = me). */
// AC: AC2-US-AUTH-03
export async function loadOwnedClass(user: AuthUser, classId: string, db: Db = prisma): Promise<Class> {
  const cls = await db.class.findFirst({
    where: { id: classId, orgId: user.orgId, ownerId: user.id },
  });
  if (!cls) throw errors.notFound();
  return cls;
}

/** Giao bài và lưu trữ dùng cùng khóa để hai thao tác không thể vượt qua nhau. */
export async function lockOwnedClass(user: AuthUser, classId: string, tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<Array<{ id: string; now: Date }>>`
    SELECT id, now() AS now FROM classes
    WHERE id = ${classId}::uuid AND org_id = ${user.orgId}::uuid AND owner_id = ${user.id}::uuid
    FOR UPDATE`;
  if (rows.length === 0) throw errors.notFound();
  return { cls: await loadOwnedClass(user, classId, tx), now: rows[0].now };
}

/**
 * AttemptManagement (API-28..31): lớp mà Student đang ghi danh (removed_at IS NULL). Khóa FOR SHARE cả lớp và dòng
 * ghi danh tới hết transaction: lưu trữ lớp (lockOwnedClass, FOR UPDATE lớp) và xóa học sinh (removeStudent,
 * FOR UPDATE ghi danh) không thể chen giữa lúc kiểm quyền và lúc tạo/ghi Attempt (BR-CLS-02, BR-CLS-06).
 * Nếu bên xóa giữ khóa trước, Postgres kiểm lại dòng ghi danh đã cập nhật sau khi chờ nên trả null. Không ghi danh → null.
 */
export async function lockStudentClass(user: AuthUser, classId: string, tx: Prisma.TransactionClient) {
  const rows = await tx.$queryRaw<Array<{ status: string; name: string; targetBand: Prisma.Decimal | null }>>`
    SELECT c.status, c.name, c.target_band AS "targetBand" FROM classes c
    JOIN enrollments e ON e.class_id = c.id
    WHERE c.id = ${classId}::uuid AND c.org_id = ${user.orgId}::uuid
      AND e.student_id = ${user.id}::uuid AND e.removed_at IS NULL
    FOR SHARE OF c, e`;
  return rows[0]
    ? {
        active: rows[0].status === "active",
        name: rows[0].name,
        targetBand: rows[0].targetBand === null ? null : Number(rows[0].targetBand),
      }
    : null;
}

/** Scope cho AssignmentManagement, gồm lớp archived để đọc lịch sử khi còn ghi danh. */
export function listAssignmentClassScope(user: AuthUser, db: Prisma.TransactionClient, classId?: string) {
  return db.class.findMany({
    where: {
      id: classId,
      orgId: user.orgId,
      ...(user.role === "teacher"
        ? { ownerId: user.id }
        : { enrollments: { some: { studentId: user.id, removedAt: null } } }),
    },
    select: { id: true, status: true },
  });
}

export async function listAssignmentRoster(
  user: AuthUser,
  classId: string,
  submittedStudentIds: string[],
  page: { page: number; pageSize: number },
  db: Prisma.TransactionClient,
) {
  await loadOwnedClass(user, classId, db);
  const where = {
    classId,
    OR: [{ removedAt: null }, { studentId: { in: submittedStudentIds } }],
  } satisfies Prisma.EnrollmentWhereInput;
  const items = await db.enrollment.findMany({
    where,
    select: { student: { select: { id: true, fullName: true } } },
    orderBy: [{ student: { fullName: "asc" } }, { studentId: "asc" }],
    skip: (page.page - 1) * page.pageSize,
    take: page.pageSize,
  });
  return { items: items.map(({ student }) => student), total: await db.enrollment.count({ where }) };
}

/** Học sinh còn ghi danh của lớp mà caller đã kiểm quyền sở hữu (ASM-14). */
export async function listActiveClassStudents(classId: string, db: Prisma.TransactionClient) {
  const rows = await db.enrollment.findMany({
    where: { classId, removedAt: null },
    select: { student: { select: { id: true, fullName: true } } },
    orderBy: { studentId: "asc" },
  });
  return rows.map(({ student }) => student);
}

/** Người xem lớp: owner, hoặc student đang ghi danh (removed_at IS NULL); lớp archived vẫn đọc được. */
// AC: AC1-US-AUTH-03, AC1-US-CLS-04
export async function loadViewableClass(user: AuthUser, classId: string): Promise<Class> {
  const cls = await prisma.class.findFirst({
    where: { id: classId, orgId: user.orgId },
  });
  if (!cls) throw errors.notFound();

  if (user.role === "teacher" && cls.ownerId === user.id) return cls;

  if (user.role === "student") {
    const enrolled = await prisma.enrollment.findFirst({
      where: { classId, studentId: user.id, removedAt: null },
    });
    if (enrolled) return cls;
  }
  throw errors.notFound();
}
