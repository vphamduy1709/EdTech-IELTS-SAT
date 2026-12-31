import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { emptyAttemptPort, type StudentAttempt, type SubmissionAttempt } from "../ports.js";

export const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
export const PATH = "/api/v1/assignments";
export let app: ReturnType<typeof createApp>;
export let teacher: Awaited<ReturnType<typeof createUser>>;
export let student: Awaited<ReturnType<typeof createUser>>;
export let teacherCookie: string;
export let studentCookie: string;
export let classId: string;
export let examId: string;
export let windowInput: { opensAt: string; deadline: string };
export let studentAttempts: StudentAttempt[];
export let submissionAttempts: SubmissionAttempt[];

export function assign(overrides: object = {}, key = randomUUID(), cookie = teacherCookie) {
  return request(app).post(PATH).set("Cookie", cookie).set("Origin", ORIGIN).set("Idempotency-Key", key)
    .send({ classId, examId, ...windowInput, durationMinutes: 60, ...overrides });
}

export function enroll(studentId = student.id, removedAt: Date | null = null) {
  return prisma.enrollment.create({ data: { classId, studentId, removedAt } });
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupAssignmentTest() {
  beforeEach(async () => {
    await resetDb();
    studentAttempts = [];
    submissionAttempts = [];
    app = createApp({
      ...emptyAttemptPort,
      listStudentAttempts: async (_user, ids) => studentAttempts.filter((row) => ids.includes(row.assignmentId)),
      listSubmittedAssignmentIds: async () => studentAttempts.filter((row) => row.status === "submitted").map((row) => row.assignmentId),
      listSubmissionAttempts: async () => submissionAttempts,
    });
    teacher = await createUser({ email: "teacher@demo.com", role: "teacher" });
    student = await createUser({ email: "student@demo.com", role: "student", fullName: "An" });
    teacherCookie = await loginCookie(app, teacher.email);
    studentCookie = await loginCookie(app, student.email);
    const cls = await prisma.class.create({
      data: { orgId: teacher.orgId, ownerId: teacher.id, name: "Lớp A", joinCode: "ABC234" },
    });
    classId = cls.id;
    const exam = await prisma.exam.create({
      data: { orgId: teacher.orgId, ownerId: teacher.id, title: "Writing practice", skill: "writing", status: "published" },
    });
    examId = exam.id;
    windowInput = {
      opensAt: new Date(Date.now() - 60_000).toISOString(),
      deadline: new Date(Date.now() + 3_600_000).toISOString(),
    };
  });
}
