import { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { AppError, errors } from "../../shared/http/errors.js";
import { generateJoinCode, normalizeJoinCode } from "./joinCode.js";
import { loadOwnedClass, loadViewableClass } from "./classroom.policy.js";
import {
  type ClassroomPorts,
  defaultClassroomPorts,
} from "./ports.js";
import type {
  CreateClassInput,
  CreateSessionInput,
  UpdateClassInput,
} from "./classroom.schema.js";

const JOIN_CODE_RETRIES = 5;

/** Lớp trả về cho Teacher (có joinCode). Student không bao giờ nhận joinCode. */
export function toClassDto(cls: {
  id: string;
  name: string;
  description: string | null;
  targetBand: Prisma.Decimal | null;
  status: string;
  archivedAt: Date | null;
  joinCode: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}, role: AuthUser["role"]) {
  const base = {
    id: cls.id,
    name: cls.name,
    description: cls.description,
    targetBand: cls.targetBand === null ? null : Number(cls.targetBand),
    status: cls.status,
    archivedAt: cls.archivedAt,
    createdAt: cls.createdAt,
    updatedAt: cls.updatedAt,
  };
  return role === "teacher" ? { ...base, joinCode: cls.joinCode } : base;
}

/** Sinh mã và retry khi trùng UNIQUE(join_code) (specs/002-classroom, edge cases). */
async function withUniqueJoinCode<T>(
  attempt: (code: string) => Promise<T>,
): Promise<T> {
  for (let i = 0; i < JOIN_CODE_RETRIES; i += 1) {
    try {
      return await attempt(generateJoinCode());
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        continue;
      }
      throw err;
    }
  }
  throw new AppError(500, "JOIN_CODE_GENERATION_FAILED", "Không thể tạo mã tham gia, thử lại sau.");
}

export async function createClass(user: AuthUser, input: CreateClassInput) {
  const cls = await withUniqueJoinCode((joinCode) =>
    prisma.class.create({
      data: {
        orgId: user.orgId,
        ownerId: user.id,
        name: input.name,
        description: input.description ?? null,
        targetBand: input.targetBand ?? null,
        joinCode,
      },
    }),
  );
  return toClassDto(cls, user.role);
}

export async function listClasses(
  user: AuthUser,
  opts: { page: number; pageSize: number; status?: "active" | "archived" },
) {
  const skip = (opts.page - 1) * opts.pageSize;

  if (user.role === "teacher") {
    const where: Prisma.ClassWhereInput = {
      orgId: user.orgId,
      ownerId: user.id,
      ...(opts.status ? { status: opts.status } : {}),
    };
    const [rows, total] = await prisma.$transaction([
      prisma.class.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: opts.pageSize }),
      prisma.class.count({ where }),
    ]);
    return { items: rows.map((r) => toClassDto(r, "teacher")), total };
  }

  // Student: lớp đang ghi danh (removed_at IS NULL) và lớp chưa lưu trữ (BR-CLS-02).
  const where: Prisma.ClassWhereInput = {
    orgId: user.orgId,
    status: "active",
    enrollments: { some: { studentId: user.id, removedAt: null } },
  };
  const [rows, total] = await prisma.$transaction([
    prisma.class.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: opts.pageSize }),
    prisma.class.count({ where }),
  ]);
  return { items: rows.map((r) => toClassDto(r, "student")), total };
}

export async function getClass(user: AuthUser, classId: string) {
  const cls = await loadViewableClass(user, classId);
  return toClassDto(cls, user.role);
}

export async function updateClass(user: AuthUser, classId: string, input: UpdateClassInput) {
  await loadOwnedClass(user, classId);
  const updated = await prisma.class.update({
    where: { id: classId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.targetBand !== undefined ? { targetBand: input.targetBand } : {}),
    },
  });
  return toClassDto(updated, "teacher");
}

export async function archiveClass(
  user: AuthUser,
  classId: string,
  ports: ClassroomPorts = defaultClassroomPorts,
) {
  const cls = await loadOwnedClass(user, classId);
  if (cls.status === "archived") {
    return toClassDto(cls, "teacher");
  }
  if (await ports.hasOpenWork(classId)) {
    throw new AppError(409, "CLASS_HAS_OPEN_WORK", "Lớp còn bài giao chưa qua deadline, không thể lưu trữ.");
  }
  const archived = await prisma.class.update({
    where: { id: classId },
    data: { status: "archived", archivedAt: new Date() },
  });
  return toClassDto(archived, "teacher");
}

/** Tạo lại mã: mã cũ mất hiệu lực ngay, học sinh đã ghi danh không bị ảnh hưởng (BR-CLS-03). */
export async function regenerateJoinCode(user: AuthUser, classId: string) {
  const cls = await loadOwnedClass(user, classId);
  if (cls.status === "archived") {
    throw new AppError(409, "CLASS_ARCHIVED", "Lớp đã lưu trữ, không thể tạo mã mới.");
  }
  const updated = await withUniqueJoinCode((joinCode) =>
    prisma.class.update({ where: { id: classId }, data: { joinCode } }),
  );
  return toClassDto(updated, "teacher");
}

/** Tìm lớp theo mã. Mã sai, mã cũ hoặc lớp đã lưu trữ đều trả cùng một lỗi (BR-CLS-05). */
async function findJoinableClass(user: AuthUser, rawCode: string) {
  const code = normalizeJoinCode(rawCode);
  const cls = await prisma.class.findFirst({
    where: { joinCode: code, status: "active", orgId: user.orgId },
    include: { owner: { select: { fullName: true } } },
  });
  if (!cls) throw errors.invalidJoinCode();
  return cls;
}

export async function previewJoin(user: AuthUser, rawCode: string) {
  const cls = await findJoinableClass(user, rawCode);
  return { classId: cls.id, className: cls.name, teacherName: cls.owner.fullName };
}

export async function joinClass(user: AuthUser, rawCode: string) {
  const cls = await findJoinableClass(user, rawCode);

  const existing = await prisma.enrollment.findUnique({
    where: { classId_studentId: { classId: cls.id, studentId: user.id } },
  });

  if (existing && existing.removedAt === null) {
    return { created: false, alreadyJoined: true, classId: cls.id };
  }
  if (existing) {
    // Từng bị xóa: kích hoạt lại đúng dòng cũ, không tạo dòng thứ hai (BR-CLS-06).
    await prisma.enrollment.update({
      where: { id: existing.id },
      data: { removedAt: null, removedBy: null },
    });
    return { created: true, alreadyJoined: false, classId: cls.id };
  }

  try {
    await prisma.enrollment.create({ data: { classId: cls.id, studentId: user.id } });
  } catch (err) {
    // Hai yêu cầu cùng lúc: UNIQUE(class_id, student_id) chặn dòng thứ hai (BR-CLS-05).
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { created: false, alreadyJoined: true, classId: cls.id };
    }
    throw err;
  }
  return { created: true, alreadyJoined: false, classId: cls.id };
}

export async function listStudents(
  user: AuthUser,
  classId: string,
  opts: { page: number; pageSize: number },
): Promise<{ items: unknown[]; total: number }> {
  await loadOwnedClass(user, classId);
  const where: Prisma.EnrollmentWhereInput = { classId, removedAt: null };
  const [rows, total] = await prisma.$transaction([
    prisma.enrollment.findMany({
      where,
      orderBy: { joinedAt: "asc" },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: { student: { select: { id: true, fullName: true, email: true } } },
    }),
    prisma.enrollment.count({ where }),
  ]);
  return {
    items: rows.map((e) => ({
      studentId: e.student.id,
      fullName: e.student.fullName,
      email: e.student.email,
      joinedAt: e.joinedAt,
    })),
    total,
  };
}

export async function removeStudent(
  user: AuthUser,
  classId: string,
  studentId: string,
  ports: ClassroomPorts = defaultClassroomPorts,
) {
  await loadOwnedClass(user, classId);
  const enrollment = await prisma.enrollment.findFirst({
    where: { classId, studentId, removedAt: null },
  });
  if (!enrollment) throw errors.notFound();

  if (await ports.hasOpenAttempt(classId, studentId)) {
    throw new AppError(409, "STUDENT_HAS_OPEN_ATTEMPT", "Học sinh còn bài làm chưa đóng, không thể xóa khỏi lớp.");
  }

  // Xóa mềm: giữ bài và điểm cũ cho thống kê của Teacher (BR-CLS-06).
  await prisma.enrollment.update({
    where: { id: enrollment.id },
    data: { removedAt: new Date(), removedBy: user.id },
  });
}

export async function createSession(user: AuthUser, classId: string, input: CreateSessionInput) {
  const cls = await loadOwnedClass(user, classId);
  if (cls.status === "archived") {
    throw new AppError(409, "CLASS_ARCHIVED", "Lớp đã lưu trữ, không thể tạo buổi học mới.");
  }
  const session = await prisma.classSession.create({
    data: {
      classId,
      title: input.title ?? null,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      meetingUrl: input.meetingUrl,
      createdBy: user.id,
    },
  });
  return session;
}

/** Buổi học chưa kết thúc của mọi lớp đang ghi danh (BR-CLS-08). */
export async function listUpcomingSessions(user: AuthUser) {
  const sessions = await prisma.classSession.findMany({
    where: {
      endsAt: { gt: new Date() },
      class: {
        orgId: user.orgId,
        status: "active",
        enrollments: { some: { studentId: user.id, removedAt: null } },
      },
    },
    orderBy: { startsAt: "asc" },
    include: { class: { select: { name: true } } },
  });
  return sessions.map((s) => ({
    id: s.id,
    classId: s.classId,
    className: s.class.name,
    title: s.title,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    meetingUrl: s.meetingUrl,
  }));
}
