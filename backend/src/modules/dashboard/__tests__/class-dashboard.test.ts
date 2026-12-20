import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { scoreNameCell } from "../score-csv.js";

const base = (id: string) => `/api/v1/classes/${id}`;
const startedAt = new Date("2026-12-16T10:00:00Z");
const endsAt = new Date("2026-12-16T10:40:00Z");
const submittedAt = new Date("2026-12-16T10:30:00Z");
let teacher: Awaited<ReturnType<typeof createUser>>;
let cls: { id: string };
let app: ReturnType<typeof createApp>;
let cookie: string;

async function assignment(lesson = cls.id, skill = "writing", title = "Bài luyện") {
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

describe("[FR-DSH-02][FR-DSH-04] API-40/42", () => {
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

  it("xác thực, giới hạn theo vai trò và lớp sở hữu, và tắt mặc định", async () => {
    const other = await createUser({ email: "other-dashboard@example.com", role: "teacher" });
    const student = await createUser({ email: "student-dashboard@example.com", role: "student" });
    const otherCookie = await loginCookie(app, other.email);
    const studentCookie = await loginCookie(app, student.email);
    vi.stubEnv("FEATURE_CLASS_DASHBOARD", undefined);
    const disabled = createApp();

    for (const suffix of ["dashboard", "scores.csv"]) {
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
  });

  it("gộp ghi danh hiện tại với lượt đã nộp, tính band công khai và giữ ô CSV trống cho điểm nháp", async () => {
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

    const stats = await request(app).get(`${base(cls.id)}/dashboard`).set("Cookie", cookie);
    expect(stats.status).toBe(200);
    expect(stats.headers["cache-control"]).toBe("no-store");
    expect(stats.body.data).toEqual({
      classId: cls.id,
      assignments: expect.arrayContaining([
        { assignmentId: writing.id, title: "Writing", eligibleCount: 4, submittedCount: 3, submissionRate: 0.75, meanBand: 7 },
        { assignmentId: reading.id, title: "Reading", eligibleCount: 3, submittedCount: 0, submissionRate: 0, meanBand: null },
      ]),
    });
    expect(stats.body.data.assignments).toHaveLength(2);
    const emptyStats = await request(app).get(`${base(other.id)}/dashboard`).set("Cookie", cookie);
    expect(emptyStats.body.data.assignments).toEqual([
      { assignmentId: empty.id, title: "Bài luyện", eligibleCount: 0, submittedCount: 0, submissionRate: null, meanBand: null },
    ]);

    const csv = await request(app).get(`${base(cls.id)}/scores.csv`).set("Cookie", cookie);
    expect(csv.status).toBe(200);
    expect(csv.headers["content-type"]).toBe("text/csv; charset=utf-8");
    expect(csv.headers["cache-control"]).toBe("no-store");
    expect(csv.headers["content-disposition"]).toContain(`attachment; filename="class-${cls.id}-scores.csv"`);
    const lines = csv.text.trimEnd().split("\r\n");
    expect(lines[0]).toBe("assignmentId,studentId,fullName,skill,submittedAt,band");
    expect(lines).toHaveLength(8);
    expect(lines).toContain(`${writing.id},${graded.id},"Ánh, ""A""",WRITING,${submittedAt.toISOString()},6.5`);
    expect(lines).toContain(`${writing.id},${removed.id},"' =Tên cần hiện nguyên văn",WRITING,${endsAt.toISOString()},7.5`);
    expect(lines).toContain(`${writing.id},${draft.id},"Chưa công bố",WRITING,${submittedAt.toISOString()},`);
    expect(lines).toContain(`${writing.id},${working.id},"Đang làm",WRITING,,`);
    expect(lines).toContain(`${reading.id},${graded.id},"Ánh, ""A""",READING,,`);
    expect(csv.text).not.toContain(`${reading.id},${removed.id}`);
    expect(csv.text).not.toContain(gone.id);
    const emptyCsv = await request(app).get(`${base(other.id)}/scores.csv`).set("Cookie", cookie);
    expect(emptyCsv.text).toBe("assignmentId,studentId,fullName,skill,submittedAt,band\r\n");
  });

  it("[NFR-PERF-04] trả thống kê 50 học sinh × 20 bài dưới một giây ở local", async () => {
    const exam = await prisma.exam.create({
      data: { orgId: teacher.orgId, ownerId: teacher.id, title: "Performance", skill: "reading", status: "published" },
    });
    const assignments = await prisma.assignment.createManyAndReturn({
      data: Array.from({ length: 20 }, () => ({
        orgId: teacher.orgId, classId: cls.id, assignedBy: teacher.id, examId: exam.id,
        opensAt: startedAt, dueAt: endsAt, durationMinutes: 40,
      })),
    });
    const students = await prisma.user.createManyAndReturn({
      data: Array.from({ length: 50 }, (_, i) => ({
        email: `performance-${i}@example.com`, fullName: `Student ${i}`, passwordHash: "unused",
      })),
    });
    await prisma.enrollment.createMany({
      data: students.map(({ id }) => ({ classId: cls.id, studentId: id })),
    });
    await prisma.attempt.createMany({
      data: assignments.flatMap(({ id }) => students.map(({ id: studentId }) => ({
        assignmentId: id, studentId, orgId: teacher.orgId, startedAt, endsAt, submittedAt,
        status: "submitted", submitSource: "manual", resultStatus: "graded", band: 6,
      }))),
    });
    const start = performance.now();
    const stats = await request(app).get(`${base(cls.id)}/dashboard`).set("Cookie", cookie);
    expect(performance.now() - start).toBeLessThan(1_000);
    expect(stats.status).toBe(200);
    expect(stats.body.data.assignments).toHaveLength(20);
    for (const row of stats.body.data.assignments) {
      expect(row).toMatchObject({ eligibleCount: 50, submittedCount: 50, submissionRate: 1, meanBand: 6 });
    }
    const csv = await request(app).get(`${base(cls.id)}/scores.csv`).set("Cookie", cookie);
    expect(csv.status).toBe(200);
    expect(csv.text.trimEnd().split("\r\n")).toHaveLength(1_001);
  });
});

it.each(["=Tên", "+Tên", "-Tên", "@Tên", "\tTên", "\rTên", "\nTên", " ＝Tên"])(
  "[FR-DSH-04] xuất %j dưới dạng văn bản CSV", (name) => {
    expect(scoreNameCell(name)).toBe(`"'${name}"`);
  },
);
