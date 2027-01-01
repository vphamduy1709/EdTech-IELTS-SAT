import { Prisma } from "@prisma/client";
import type { Class } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { writeAudit } from "../../shared/audit.js";
import { AppError, errors } from "../../shared/http/errors.js";
import { generateJoinCode, normalizeJoinCode } from "./joinCode.js";
import { loadOwnedClass, loadViewableClass, lockOwnedClass } from "./classroom.policy.js";
import { type ClassroomPorts, defaultClassroomPorts } from "./ports.js";
import type { CreateClassInput, CreateSessionInput, UpdateClassInput } from "./classroom.schema.js";

type Db = Prisma.TransactionClient | typeof prisma;

const JOIN_CODE_RETRIES = 5;

// ---------------------------------------------------------------- DTO (API contract v1.1 §6)

/** StudentClass: không có joinCode và roster. */
export function toStudentClass(cls: Class) {
  return {
    id: cls.id,
    teacherId: cls.ownerId,
    name: cls.name,
    description: cls.description ?? "",
    targetBand: cls.targetBand === null ? null : Number(cls.targetBand),
    archivedAt: cls.archivedAt ? cls.archivedAt.toISOString() : null,
  };
}

/** TeacherClass: StudentClass + joinCode. */
export function toTeacherClass(cls: Class) {
  return { ...toStudentClass(cls), joinCode: cls.joinCode };
}

/** SessionView: có className (v1.1.1). */
export function toSessionView(s: {
  id: string;
  classId: string;
  startsAt: Date;
  endsAt: Date;
  meetingUrl: string;
  class: { name: string };
}) {
  return {
    id: s.id,
    classId: s.classId,
    className: s.class.name,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
    meetingUrl: s.meetingUrl,
  };
}

const sessionOrder: Prisma.ClassSessionOrderByWithRelationInput[] = [{ startsAt: "asc" }, { id: "asc" }];

/** Mã chưa ai dùng. Kiểm tra trước khi ghi để không làm hỏng transaction khi trùng UNIQUE. */
async function freshJoinCode(db: Db): Promise<string> {
  for (let i = 0; i < JOIN_CODE_RETRIES; i += 1) {
    const code = generateJoinCode();
    const taken = await db.class.findUnique({ where: { joinCode: code }, select: { id: true } });
    if (!taken) return code;
  }
  throw new AppError(500, "INTERNAL_ERROR", "Không thể tạo mã tham gia, thử lại sau.");
}

// ---------------------------------------------------------------- Teacher: lớp

/** API-04 */
// AC: AC1-US-CLS-01
export async function createClass(user: AuthUser, input: CreateClassInput, db: Db = prisma) {
  const cls = await db.class.create({
    data: {
      orgId: user.orgId,
      ownerId: user.id,
      name: input.name,
      description: input.description,
      targetBand: input.targetBand,
      joinCode: await freshJoinCode(db),
    },
  });
  return toTeacherClass(cls);
}

/** API-05: Teacher thấy cả lớp archived; Student chỉ lớp active đang ghi danh. Sort createdAt rồi id. */
export async function listClasses(user: AuthUser, opts: { page: number; pageSize: number }) {
  const skip = (opts.page - 1) * opts.pageSize;
  const isTeacher = user.role === "teacher";
  const where: Prisma.ClassWhereInput = isTeacher
    ? { orgId: user.orgId, ownerId: user.id }
    : { orgId: user.orgId, status: "active", enrollments: { some: { studentId: user.id, removedAt: null } } };
  const [rows, total] = await prisma.$transaction([
    prisma.class.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: opts.pageSize }),
    prisma.class.count({ where }),
  ]);
  return { items: rows.map((r) => (isTeacher ? toTeacherClass(r) : toStudentClass(r))), total };
}

/** API-06: Teacher owner nhận TeacherClassDetail kèm mọi buổi học của lớp (FR-CLS-05). */
// AC: AC1-US-CLS-05
export async function getClass(user: AuthUser, classId: string) {
  const cls = await loadViewableClass(user, classId);
  if (user.role !== "teacher") return toStudentClass(cls);
  const sessions = await prisma.classSession.findMany({
    where: { classId },
    orderBy: sessionOrder,
    include: { class: { select: { name: true } } },
  });
  return { ...toTeacherClass(cls), sessions: sessions.map(toSessionView) };
}

/** API-07: lớp archived chỉ đọc → 409 CLASS_ARCHIVED. */
// AC: AC1-US-CLS-01, AC4-US-CLS-01
export async function updateClass(user: AuthUser, classId: string, input: UpdateClassInput) {
  const cls = await loadOwnedClass(user, classId);
  if (cls.status === "archived") throw errors.classArchived("Lớp đã lưu trữ, không thể sửa.");
  const updated = await prisma.class.update({
    where: { id: classId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.targetBand !== undefined ? { targetBand: input.targetBand } : {}),
    },
  });
  return toTeacherClass(updated);
}

/** API-08: 204; archive lặp lại vẫn 204; còn bài chưa qua deadline/Attempt chưa đóng → 409 CLASS_BUSY. */
// AC: AC2-US-CLS-01, AC3-US-CLS-01
export async function archiveClass(user: AuthUser, classId: string, ports: ClassroomPorts = defaultClassroomPorts) {
  await prisma.$transaction(async (tx) => {
    const { cls, now } = await lockOwnedClass(user, classId, tx);
    if (cls.status === "archived") return;
    if (await ports.hasOpenWork(classId, tx)) throw errors.classBusy();
    await tx.class.update({ where: { id: classId }, data: { status: "archived", archivedAt: now } });
  });
}

/** API-09: mã mới, mã cũ hết hiệu lực, enrollment giữ nguyên; audit trong cùng transaction (BR-CLS-03). */
// AC: AC1-US-CLS-02
export async function regenerateJoinCode(user: AuthUser, classId: string, db: Prisma.TransactionClient) {
  const cls = await loadOwnedClass(user, classId, db);
  if (cls.status === "archived") throw errors.classArchived("Lớp đã lưu trữ, không thể tạo mã mới.");
  const updated = await db.class.update({ where: { id: classId }, data: { joinCode: await freshJoinCode(db) } });
  await writeAudit(db, {
    orgId: user.orgId,
    actorId: user.id,
    action: "class.join_code.regenerate",
    entityType: "class",
    entityId: classId,
  });
  return { joinCode: updated.joinCode };
}

// ---------------------------------------------------------------- Student: tham gia lớp

/** Mã sai, mã cũ hoặc lớp archived đều trả cùng một lỗi (BR-CLS-05). */
// AC: AC2-US-CLS-03
async function findJoinableClass(user: AuthUser, rawCode: string) {
  const cls = await prisma.class.findFirst({
    where: { joinCode: normalizeJoinCode(rawCode), status: "active", orgId: user.orgId },
    include: { owner: { select: { fullName: true } } },
  });
  if (!cls) throw errors.invalidJoinCode();
  return cls;
}

/** API-10: chỉ tên lớp và tên giáo viên. */
// AC: AC1-US-CLS-03
export async function previewJoin(user: AuthUser, rawCode: string) {
  const cls = await findJoinableClass(user, rawCode);
  return { className: cls.name, teacherName: cls.owner.fullName };
}

/** API-11: 200 { class, enrollmentId, alreadyJoined }; tham gia lại thì kích hoạt dòng cũ (BR-CLS-06). */
// AC: AC1-US-CLS-03, AC3-US-CLS-03
export async function joinClass(user: AuthUser, rawCode: string) {
  const cls = await findJoinableClass(user, rawCode);
  const result = (enrollmentId: string, alreadyJoined: boolean) => ({
    class: toStudentClass(cls),
    enrollmentId,
    alreadyJoined,
  });

  const existing = await prisma.enrollment.findUnique({
    where: { classId_studentId: { classId: cls.id, studentId: user.id } },
  });
  if (existing && existing.removedAt === null) return result(existing.id, true);
  if (existing) {
    await prisma.enrollment.update({ where: { id: existing.id }, data: { removedAt: null, removedBy: null } });
    return result(existing.id, false);
  }
  try {
    const created = await prisma.enrollment.create({ data: { classId: cls.id, studentId: user.id } });
    return result(created.id, false);
  } catch (err) {
    // Hai yêu cầu cùng lúc: UNIQUE(class_id, student_id) chặn dòng thứ hai (BR-CLS-05).
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const row = await prisma.enrollment.findUniqueOrThrow({
        where: { classId_studentId: { classId: cls.id, studentId: user.id } },
      });
      return result(row.id, true);
    }
    throw err;
  }
}

// ---------------------------------------------------------------- Teacher: roster

/** API-12: roster active, không trả email; sort joinedAt rồi id. */
export async function listStudents(user: AuthUser, classId: string, opts: { page: number; pageSize: number }) {
  await loadOwnedClass(user, classId);
  const where: Prisma.EnrollmentWhereInput = { classId, removedAt: null };
  const [rows, total] = await prisma.$transaction([
    prisma.enrollment.findMany({
      where,
      orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: { student: { select: { id: true, fullName: true } } },
    }),
    prisma.enrollment.count({ where }),
  ]);
  return {
    items: rows.map((e) => ({
      studentId: e.student.id,
      fullName: e.student.fullName,
      joinedAt: e.joinedAt.toISOString(),
    })),
    total,
  };
}

/**
 * API-13: xóa mềm; đã inactive vẫn 204; còn Attempt chưa đóng → 409 ACTIVE_ATTEMPT_EXISTS; có audit.
 * Khóa dòng ghi danh FOR UPDATE trước khi hỏi Attempt đang mở, trong cùng transaction với lúc xóa: bắt đầu làm bài
 * giữ FOR SHARE dòng này (lockStudentClass) nên hai thao tác chạy tuần tự, không để lại Attempt mở của học sinh đã xóa.
 */
// AC: AC1-US-CLS-04, AC2-US-CLS-04
export async function removeStudent(
  user: AuthUser,
  classId: string,
  studentId: string,
  ports: ClassroomPorts = defaultClassroomPorts,
) {
  await loadOwnedClass(user, classId);
  await prisma.$transaction(async (tx) => {
    const [locked] = await tx.$queryRaw<Array<{ id: string; removed_at: Date | null; now: Date }>>`
      SELECT id, removed_at, now() AS now FROM enrollments
      WHERE class_id = ${classId}::uuid AND student_id = ${studentId}::uuid
      FOR UPDATE`;
    if (!locked) throw errors.notFound();
    if (locked.removed_at !== null) return;

    if (await ports.hasOpenAttempt(classId, studentId, tx)) throw errors.activeAttemptExists();

    await tx.enrollment.update({ where: { id: locked.id }, data: { removedAt: locked.now, removedBy: user.id } });
    await writeAudit(tx, {
      orgId: user.orgId,
      actorId: user.id,
      action: "class.student.remove",
      entityType: "enrollment",
      entityId: locked.id,
      diff: { classId, studentId },
    });
  });
}

// ---------------------------------------------------------------- Buổi học

/** API-14: lớp archived → 409 CLASS_ARCHIVED. Title không có trên wire nên để trống (ERD cho phép null). */
// AC: AC1-US-CLS-05, AC4-US-CLS-01
export async function createSession(
  user: AuthUser,
  classId: string,
  input: CreateSessionInput,
  db: Prisma.TransactionClient,
) {
  const cls = await loadOwnedClass(user, classId, db);
  if (cls.status === "archived") throw errors.classArchived("Lớp đã lưu trữ, không thể tạo buổi học mới.");
  const session = await db.classSession.create({
    data: {
      classId,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      meetingUrl: input.meetingUrl,
      createdBy: user.id,
    },
    include: { class: { select: { name: true } } },
  });
  return toSessionView(session);
}

function upcomingSessionScope(user: AuthUser, now: Date): Prisma.ClassSessionWhereInput {
  return {
    endsAt: { gt: now },
    class: { orgId: user.orgId, status: "active", enrollments: { some: { studentId: user.id, removedAt: null } } },
  };
}

/** API-39: cùng phạm vi lịch API-15, dùng đồng hồ của transaction dashboard. */
export async function listStudentHomeSessions(user: AuthUser, now: Date, db: Prisma.TransactionClient) {
  const rows = await db.classSession.findMany({
    where: upcomingSessionScope(user, now),
    orderBy: sessionOrder,
    include: { class: { select: { name: true } } },
  });
  return rows.map(toSessionView);
}

/** API-15: buổi chưa kết thúc (endsAt > now) của mọi lớp active đang ghi danh; có phân trang (v1.1.1). */
// AC: AC1-US-CLS-06
export async function listUpcomingSessions(user: AuthUser, opts: { page: number; pageSize: number }) {
  const where = upcomingSessionScope(user, new Date());
  const [rows, total] = await prisma.$transaction([
    prisma.classSession.findMany({
      where,
      orderBy: sessionOrder,
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: { class: { select: { name: true } } },
    }),
    prisma.classSession.count({ where }),
  ]);
  return { items: rows.map(toSessionView), total };
}
