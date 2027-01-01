import request from "supertest";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";

export const base = (id: string) => `/api/v1/classes/${id}`;
export const startedAt = new Date("2026-12-16T10:00:00Z");
export const endsAt = new Date("2026-12-16T10:40:00Z");
export const submittedAt = new Date("2026-12-16T10:30:00Z");
export let teacher: Awaited<ReturnType<typeof createUser>>;
export let cls: { id: string };
export let app: ReturnType<typeof createApp>;
export let cookie: string;

export async function assignment(lesson = cls.id, skill = "writing", title = "Bài luyện") {
  const exam = await prisma.exam.create({
    data: { orgId: teacher.orgId, ownerId: teacher.id, title, skill, status: "published" },
  });
  return prisma.assignment.create({
    data: {
      orgId: teacher.orgId, classId: lesson, assignedBy: teacher.id, examId: exam.id,
      opensAt: startedAt, dueAt: endsAt, durationMinutes: 40,
    },
  });
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupDashboardTest() {
  beforeEach(async () => {
    await resetDb();
    vi.stubEnv("FEATURE_CLASS_DASHBOARD", "true");
    app = createApp();
    teacher = await createUser({ email: "teacher-dashboard@example.com", role: "teacher" });
    cookie = await loginCookie(app, teacher.email);
    cls = await prisma.class.create({
      data: { orgId: teacher.orgId, ownerId: teacher.id, name: "Lớp dashboard", joinCode: "ABC234" },
    });
  });

  afterEach(() => { vi.unstubAllEnvs(); });
}

/** Lớp có đủ tình huống: đã công bố, mới lưu nháp, đang làm, đã nộp rồi rời lớp, rời lớp khi chưa nộp; kèm một lớp trống. */
export async function seedScores() {
  const [graded, draft, working, removed, gone] = await prisma.user.createManyAndReturn({
    data: ["Ánh, \"A\"", "Chưa công bố", "Đang làm", " =Tên cần hiện nguyên văn", "Đã rời lớp"].map((fullName, index) => ({
      email: `dashboard-${index}@example.com`, fullName, passwordHash: "unused",
    })),
  });
  await prisma.enrollment.createMany({
    data: [graded, draft, working, removed, gone].map(({ id }, index) => ({
      classId: cls.id, studentId: id, removedAt: index >= 3 ? endsAt : null,
    })),
  });
  const writing = await assignment(cls.id, "writing", "Writing");
  const reading = await assignment(cls.id, "reading", "Reading");
  const sharedAttempt = { assignmentId: writing.id, orgId: teacher.orgId, startedAt, endsAt };
  await prisma.attempt.createMany({
    data: [
      { ...sharedAttempt, studentId: graded.id, status: "submitted", submitSource: "manual",
        submittedAt, resultStatus: "graded", band: 6.5 },
      { ...sharedAttempt, studentId: removed.id, status: "submitted", submitSource: "server_close",
        submittedAt: endsAt, resultStatus: "graded", band: 7.5 },
      { ...sharedAttempt, studentId: working.id },
    ],
  });
  const writingDraft = await prisma.attempt.create({
    data: { ...sharedAttempt, studentId: draft.id, status: "submitted", submitSource: "manual", submittedAt },
  });
  const section = await prisma.examSection.create({
    data: { examId: writing.examId, kind: "writing_task", position: 1, body: "Discuss both views." },
  });
  const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
  const question = await prisma.question.create({
    data: { examId: writing.examId, groupId: group.id, position: 1, number: 1, type: "essay", content: { min_words: 250 } },
  });
  await prisma.grade.create({
    data: { attemptId: writingDraft.id, questionId: question.id, graderId: teacher.id, status: "draft", overallBand: 9 },
  });
  const other = await prisma.class.create({
    data: { orgId: teacher.orgId, ownerId: teacher.id, name: "Lớp khác", joinCode: "XYZ567" },
  });
  const empty = await assignment(other.id);
  return { graded, draft, working, removed, gone, writing, reading, other, empty };
}

/** Cùng một bộ kiểm tra quyền cho API-40 (dashboard) và API-42 (scores.csv). */
export async function expectTeacherOnly(suffix: "dashboard" | "scores.csv") {
  const other = await createUser({ email: "other-dashboard@example.com", role: "teacher" });
  const student = await createUser({ email: "student-dashboard@example.com", role: "student" });
  const otherCookie = await loginCookie(app, other.email);
  const studentCookie = await loginCookie(app, student.email);
  vi.stubEnv("FEATURE_CLASS_DASHBOARD", undefined);
  const disabled = createApp();

  const path = `${base(cls.id)}/${suffix}`;
  expect((await request(app).get(path)).status).toBe(401);
  expect((await request(app).get(path).set("Cookie", studentCookie)).status).toBe(403);
  const otherClass = await request(app).get(path).set("Cookie", otherCookie);
  expect(otherClass.status).toBe(404);
  expect(otherClass.body.error.code).toBe("NOT_FOUND");
  expect((await request(app).get(`${base("bad-id")}/${suffix}`).set("Cookie", cookie)).status).toBe(404);
  const off = await request(disabled).get(path).set("Cookie", cookie);
  expect(off.status).toBe(404);
  expect(off.body.error.code).toBe("FEATURE_DISABLED");
}
