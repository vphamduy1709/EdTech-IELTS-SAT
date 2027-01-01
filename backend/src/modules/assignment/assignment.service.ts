import { Prisma, type Assignment } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { listAssignmentClassScope, listAssignmentRoster, lockOwnedClass } from "../classroom/classroom.policy.js";
import { listAssignedExamSummaries, lockAssignedContent, lockAssignmentExam } from "../exam/exam.policy.js";
import { findReadingBandScale } from "../grading/band-scale.port.js";
import { prisma } from "../../shared/db/prisma.js";
import { AppError, errors } from "../../shared/http/errors.js";
import type { Pagination } from "../../shared/http/pagination.js";
import type { AssignmentInput } from "./assignment.schema.js";
import { assignmentState, submissionState } from "./assignment.state.js";
import type { AssignmentAttemptPort, StudentAttempt } from "./ports.js";

type Page = Pick<Pagination, "page" | "pageSize">;
type ExamSummary = { title: string; skill: string };

function toTeacherAssignment(assignment: Assignment, exam: ExamSummary) {
  return {
    id: assignment.id,
    classId: assignment.classId,
    examId: assignment.examId,
    opensAt: assignment.opensAt.toISOString(),
    deadline: assignment.dueAt.toISOString(),
    durationMinutes: assignment.durationMinutes,
    createdAt: assignment.createdAt.toISOString(),
    title: exam.title,
    skill: exam.skill === "reading" ? "READING" as const : "WRITING" as const,
  };
}

function toStudentAssignment(
  assignment: Assignment, exam: ExamSummary, now: Date, activeClass: boolean, attempt?: StudentAttempt,
) {
  return {
    ...toTeacherAssignment(assignment, exam),
    ...assignmentState(assignment, now, activeClass, attempt),
    attemptId: attempt?.id ?? null,
    serverNow: now.toISOString(),
  };
}

// AC: AC1-US-ASG-01, AC2-US-ASG-01, AC3-US-ASG-01, AC4-US-ASG-01
export async function createAssignment(user: AuthUser, input: AssignmentInput, tx: Prisma.TransactionClient) {
  const { cls } = await lockOwnedClass(user, input.classId, tx);
  if (cls.status !== "active") throw errors.classArchived("Lớp đã lưu trữ, không thể giao bài mới.");

  const exam = await lockAssignmentExam(user, input.examId, tx);
  if (exam.status !== "published") {
    throw new AppError(409, "EXAM_NOT_PUBLISHED", "Hãy xuất bản đề trước khi giao bài.");
  }

  let bandScaleId = exam.bandScaleId;
  if (exam.skill === "reading") {
    bandScaleId = await findReadingBandScale(user.orgId, exam.totalQuestions, bandScaleId, tx);
    if (!bandScaleId) {
      throw new AppError(503, "READING_CONFIG_UNAVAILABLE", "Chưa có bảng quy đổi band hợp lệ cho số câu của đề.");
    }
  }

  if (!exam.lockedAt || bandScaleId !== exam.bandScaleId) {
    await lockAssignedContent(input.examId, exam.lockedAt ?? exam.now, bandScaleId, tx);
  }
  const assignment = await tx.assignment.create({
    data: {
      classId: input.classId,
      examId: input.examId,
      orgId: user.orgId,
      assignedBy: user.id,
      opensAt: new Date(input.opensAt),
      dueAt: new Date(input.deadline),
      durationMinutes: input.durationMinutes,
      createdAt: exam.now,
    },
  });
  return toTeacherAssignment(assignment, exam);
}

const READ_SNAPSHOT = { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead };
const SUBMISSION_GRACE_MS = 30_000;

async function serverNow(db: Prisma.TransactionClient) {
  const [row] = await db.$queryRaw<Array<{ now: Date }>>`SELECT now() AS now`;
  return row.now;
}

async function examSummaries(orgId: string, rows: { examId: string }[], db: Prisma.TransactionClient) {
  const ids = [...new Set(rows.map(({ examId }) => examId))];
  const exams = await listAssignedExamSummaries(orgId, ids, db);
  const byId = new Map(exams.map((exam) => [exam.id, exam]));
  return (examId: string) => {
    const exam = byId.get(examId);
    if (!exam) throw errors.notFound();
    return exam;
  };
}

/** Bài giao của lớp mà caller đã kiểm quyền sở hữu (API-40/42). */
export async function listClassDashboardAssignments(orgId: string, classId: string, db: Prisma.TransactionClient) {
  const rows = await db.assignment.findMany({
    where: { orgId, classId },
    select: { id: true, examId: true },
    orderBy: [{ dueAt: "asc" }, { id: "asc" }],
  });
  const exam = await examSummaries(orgId, rows, db);
  return rows.map(({ id, examId }) => {
    const { title, skill } = exam(examId);
    return { id, title, skill };
  });
}

// AC: AC1-US-ASG-03, AC2-US-ASG-02
export function listAssignments(
  user: AuthUser, opts: Page & { classId?: string }, port: AssignmentAttemptPort,
) {
  return prisma.$transaction(async (db) => {
    const classes = await listAssignmentClassScope(user, db, opts.classId);
    const isStudent = user.role === "student";
    const active = new Set(classes.filter((cls) => cls.status === "active").map(({ id }) => id));
    const archived = classes.filter((cls) => cls.status === "archived").map(({ id }) => id);
    const history = isStudent && archived.length > 0 ? await port.listSubmittedAssignmentIds(user, db) : [];
    const where: Prisma.AssignmentWhereInput = {
      orgId: user.orgId,
      ...(isStudent ? {
        status: "active",
        OR: [{ classId: { in: [...active] } }, { classId: { in: archived }, id: { in: history } }],
      } : { classId: { in: classes.map(({ id }) => id) } }),
    };
    const rows = await db.assignment.findMany({
      where,
      orderBy: [{ dueAt: "asc" }, { id: "asc" }],
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    });
    const total = await db.assignment.count({ where });
    const exam = await examSummaries(user.orgId, rows, db);
    if (!isStudent) return { items: rows.map((row) => toTeacherAssignment(row, exam(row.examId))), total };

    const now = await serverNow(db);
    const attempts = await port.listStudentAttempts(user, rows.map(({ id }) => id), db);
    const byAssignment = new Map(attempts.map((attempt) => [attempt.assignmentId, attempt]));
    return {
      items: rows.map((row) => toStudentAssignment(
        row, exam(row.examId), now, active.has(row.classId), byAssignment.get(row.id),
      )),
      total,
    };
  }, READ_SNAPSHOT);
}

/** API-39: chỉ bài chưa nộp của lớp active, gồm Attempt đang trong thời gian ân hạn. */
export async function listDueStudentAssignments(
  user: AuthUser, now: Date, port: AssignmentAttemptPort, db: Prisma.TransactionClient,
) {
  const classes = await listAssignmentClassScope(user, db);
  const activeClassIds = classes.filter(({ status }) => status === "active").map(({ id }) => id);
  if (activeClassIds.length === 0) return [];

  const rows = await db.assignment.findMany({
    where: {
      orgId: user.orgId,
      status: "active",
      classId: { in: activeClassIds },
      dueAt: { gte: new Date(+now - SUBMISSION_GRACE_MS) },
    },
    orderBy: [{ dueAt: "asc" }, { id: "asc" }],
  });
  if (rows.length === 0) return [];

  const attempts = await port.listStudentAttempts(user, rows.map(({ id }) => id), db);
  const byAssignment = new Map(attempts.map((attempt) => [attempt.assignmentId, attempt]));
  const due = rows.filter((row) => {
    const attempt = byAssignment.get(row.id);
    if (attempt?.status === "submitted") return false;
    return row.dueAt >= now
      || (attempt?.status === "in_progress" && +now <= +attempt.endsAt + SUBMISSION_GRACE_MS);
  });
  const exam = await examSummaries(user.orgId, due, db);
  return due.map((row) => toStudentAssignment(row, exam(row.examId), now, true, byAssignment.get(row.id)));
}

async function loadAssignment(user: AuthUser, id: string, db: Prisma.TransactionClient) {
  const row = await db.assignment.findFirst({ where: { id, orgId: user.orgId } });
  if (!row) throw errors.notFound();
  const [cls] = await listAssignmentClassScope(user, db, row.classId);
  if (!cls) throw errors.notFound();
  return { row, cls };
}

export function getAssignment(user: AuthUser, id: string, port: AssignmentAttemptPort) {
  return prisma.$transaction(async (db) => {
    const { row, cls } = await loadAssignment(user, id, db);
    const exam = await examSummaries(user.orgId, [row], db);
    if (user.role === "teacher") return toTeacherAssignment(row, exam(row.examId));
    if (row.status !== "active") throw errors.notFound();
    const [attempt] = await port.listStudentAttempts(user, [id], db);
    if (cls.status !== "active" && attempt?.status !== "submitted") throw errors.notFound();
    return toStudentAssignment(row, exam(row.examId), await serverNow(db), cls.status === "active", attempt);
  }, READ_SNAPSHOT);
}

// AC: AC1-US-ASG-04
export function listSubmissions(user: AuthUser, id: string, page: Page, port: AssignmentAttemptPort) {
  return prisma.$transaction(async (db) => {
    const { row } = await loadAssignment(user, id, db);
    const attempts = await port.listSubmissionAttempts(user, id, db);
    const byStudent = new Map(attempts.map((attempt) => [attempt.studentId, attempt]));
    const submittedIds = attempts.filter(({ status }) => status === "submitted").map(({ studentId }) => studentId);
    const { items, total } = await listAssignmentRoster(user, row.classId, submittedIds, page, db);
    return {
      items: items.map((student) => {
        const attempt = byStudent.get(student.id);
        return { studentId: student.id, fullName: student.fullName, attemptId: attempt?.id ?? null, ...submissionState(attempt) };
      }),
      total,
    };
  }, READ_SNAPSHOT);
}

/** ClassManagement gọi trong transaction đã khóa lớp, để archive an toàn khi giao đồng thời. */
export async function hasOpenAssignment(classId: string, db: Prisma.TransactionClient) {
  const now = await serverNow(db);
  return (await db.assignment.findFirst({
    where: { classId, status: "active", dueAt: { gte: now } },
    select: { id: true },
  })) !== null;
}
