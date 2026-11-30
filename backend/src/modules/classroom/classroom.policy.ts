import type { Class } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";

/**
 * Một nơi duy nhất quyết định ai được xem/sửa lớp (database-design.md §2).
 * Sai phạm vi trả 404 để không xác nhận lớp có tồn tại (overall-design.md §3.1).
 */

/** Teacher sở hữu lớp này (classes.owner_id = me). */
export async function loadOwnedClass(user: AuthUser, classId: string): Promise<Class> {
  const cls = await prisma.class.findFirst({
    where: { id: classId, orgId: user.orgId, ownerId: user.id },
  });
  if (!cls) throw errors.notFound();
  return cls;
}

/** Người xem lớp: owner, hoặc student đang ghi danh (removed_at IS NULL). */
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
