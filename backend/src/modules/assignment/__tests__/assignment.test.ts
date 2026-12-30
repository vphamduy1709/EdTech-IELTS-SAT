import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { ACADEMIC_READING_40 } from "../../../../prisma/band-scales.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import { emptyAttemptPort, type StudentAttempt, type SubmissionAttempt } from "../ports.js";
import { assignmentState } from "../assignment.state.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const PATH = "/api/v1/assignments";
let app: ReturnType<typeof createApp>;
let teacher: Awaited<ReturnType<typeof createUser>>;
let student: Awaited<ReturnType<typeof createUser>>;
let teacherCookie: string;
let studentCookie: string;
let classId: string;
let examId: string;
let windowInput: { opensAt: string; deadline: string };
let studentAttempts: StudentAttempt[];
let submissionAttempts: SubmissionAttempt[];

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

function assign(overrides: object = {}, key = randomUUID(), cookie = teacherCookie) {
  return request(app).post(PATH).set("Cookie", cookie).set("Origin", ORIGIN).set("Idempotency-Key", key)
    .send({ classId, examId, ...windowInput, durationMinutes: 60, ...overrides });
}

function enroll(studentId = student.id, removedAt: Date | null = null) {
  return prisma.enrollment.create({ data: { classId, studentId, removedAt } });
}

describe("[FR-ASG-01][FR-ASG-02][TC-012] giao đề và cổng theo giờ DB", () => {
  it("[AC-004-01] tạo bài, khóa nội dung đề và chỉ thực hiện một lần khi gửi lặp", async () => {
    const key = randomUUID();
    const [first, replay] = await Promise.all([assign({}, key), assign({}, key)]);
    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(first.body).toEqual(replay.body);
    expect(first.headers["cache-control"]).toBe("no-store");
    expect(first.body.data).toEqual({
      id: expect.any(String), classId, examId, ...windowInput, createdAt: expect.any(String),
      durationMinutes: 60, title: "Writing practice", skill: "WRITING",
    });
    expect(await prisma.assignment.count()).toBe(1);
    const exam = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(exam.lockedAt?.toISOString()).toBe(first.body.data.createdAt);
    const update = await request(app).put(`/api/v1/exams/${examId}/draft`)
      .set("Cookie", teacherCookie).set("Origin", ORIGIN).send({ prompt: "Đề mới", minWords: 250 });
    expect(update.status).toBe(409);
    expect(update.body.error.code).toBe("EXAM_LOCKED");
    const conflict = await assign({ durationMinutes: 45 }, key);
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("[AC-004-02] chặn nháp, thời gian sai, thời lượng sai và lớp lưu trữ", async () => {
    const invalid = await assign({ deadline: windowInput.opensAt });
    expect(invalid.status).toBe(422);
    expect(invalid.body.error).toMatchObject({ code: "INVALID_ASSIGNMENT_WINDOW", details: [{ path: "/deadline" }] });
    const duration = await assign({ durationMinutes: 0 });
    expect(duration.status).toBe(422);
    expect(duration.body.error.details[0].path).toBe("/durationMinutes");
    await prisma.exam.update({ where: { id: examId }, data: { status: "draft" } });
    const draft = await assign();
    expect(draft.status).toBe(409);
    expect(draft.body.error.code).toBe("EXAM_NOT_PUBLISHED");
    await prisma.class.update({ where: { id: classId }, data: { status: "archived" } });
    const archived = await assign();
    expect(archived.status).toBe(409);
    expect(archived.body.error.code).toBe("CLASS_ARCHIVED");
    expect(await prisma.assignment.count()).toBe(0);
  });

  it("[AC-004-01][AC-004-02] chỉ giao Reading khi có bảng band đúng số câu và giữ bảng đã chọn khi giao thêm", async () => {
    await prisma.exam.update({ where: { id: examId }, data: { skill: "reading" } });
    const section = await prisma.examSection.create({ data: { examId, kind: "reading_passage", position: 1 } });
    const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
    await prisma.question.createMany({
      data: Array.from({ length: 40 }, (_, index) => ({
        examId, groupId: group.id, position: index + 1, number: index + 1, type: "tfng", content: {},
      })),
    });
    const missing = await assign();
    expect(missing.status).toBe(503);
    expect(missing.body.error.code).toBe("READING_CONFIG_UNAVAILABLE");
    expect((await prisma.exam.findUniqueOrThrow({ where: { id: examId } })).lockedAt).toBeNull();
    await prisma.bandScale.create({ data: ACADEMIC_READING_40 });
    expect((await assign()).status).toBe(201);
    const first = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    await prisma.bandScale.create({ data: {
      ...ACADEMIC_READING_40, id: randomUUID(), orgId: teacher.orgId, code: "local-40",
    } });
    expect((await assign()).status).toBe(201);
    const next = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(next.bandScaleId).toBe(ACADEMIC_READING_40.id);
    expect(next.lockedAt).toEqual(first.lockedAt);
  });

  it("[AC-004-04] trả đóng trước giờ mở và sau deadline, cho học sinh vào lớp muộn thấy bài đang mở", async () => {
    const time = Date.now();
    const future = await assign({ opensAt: new Date(time + 300_000), deadline: new Date(time + 900_000) });
    const open = await assign();
    const past = await assign({ opensAt: new Date(time - 900_000), deadline: new Date(time - 60_000) });
    for (const result of [future, open, past]) expect(result.status).toBe(201);
    expect((await request(app).get(PATH).set("Cookie", studentCookie)).body.data).toEqual([]);
    await enroll();
    for (const [record, status, canStartOrResume] of [
      [future, "NOT_OPEN", false], [open, "OPEN", true], [past, "OVERDUE", false],
    ] as const) {
      const response = await request(app).get(`${PATH}/${record.body.data.id}`).set("Cookie", studentCookie);
      expect(response.status).toBe(200);
      expect(response.body.data).toMatchObject({ status, canStartOrResume, attemptId: null, serverNow: expect.any(String) });
      expect(response.body.data).not.toHaveProperty("answer");
    }
    const filtered = await request(app).get(PATH).query({ classId, pageSize: 1 }).set("Cookie", studentCookie);
    expect(filtered.body.pagination).toEqual({ page: 1, pageSize: 1, total: 3 });
    expect(filtered.body.data).toHaveLength(1);
  });
});

describe("[FR-ASG-03] trạng thái và quyền đọc", () => {
  it("dùng biên giờ mở/deadline inclusive và không resume sau endsAt kể cả trong grace", () => {
    const opensAt = new Date("2026-12-04T10:00:00Z");
    const dueAt = new Date("2026-12-04T11:00:00Z");
    const window = { opensAt, dueAt };
    expect(assignmentState(window, opensAt, true)).toMatchObject({ status: "OPEN", canStartOrResume: true });
    expect(assignmentState(window, dueAt, true)).toMatchObject({ status: "OPEN", canStartOrResume: true });
    const ongoing = { assignmentId: randomUUID(), id: randomUUID(), status: "in_progress", endsAt: dueAt } as const;
    expect(assignmentState(window, new Date(+dueAt + 1), true, ongoing)).toMatchObject({ status: "OPEN", canStartOrResume: false });
    expect(assignmentState(window, new Date(+dueAt - 1), true, ongoing)).toMatchObject({ status: "OPEN", canStartOrResume: true });
    expect(assignmentState(window, new Date(+dueAt - 1), false, ongoing)).toMatchObject({ canStartOrResume: false });
  });

  it("[AC-004-03] đọc SUBMITTED/GRADED qua port, lớp archive chỉ còn bài đã nộp và xóa ghi danh mất quyền", async () => {
    const submitted = await assign();
    const graded = await assign();
    await assign();
    await enroll();
    studentAttempts = [submitted, graded].map((res, index) => ({
      id: randomUUID(), assignmentId: res.body.data.id, status: "submitted", graded: index === 1,
    }));
    await prisma.class.update({ where: { id: classId }, data: { status: "archived" } });
    const response = await request(app).get(PATH).set("Cookie", studentCookie);
    expect(response.body.data.map((row: { status: string }) => row.status).sort()).toEqual(["GRADED", "SUBMITTED"]);
    expect(response.body.data.every((row: { canStartOrResume: boolean }) => !row.canStartOrResume)).toBe(true);
    await prisma.enrollment.updateMany({ where: { classId, studentId: student.id }, data: { removedAt: new Date() } });
    expect((await request(app).get(`${PATH}/${submitted.body.data.id}`).set("Cookie", studentCookie)).status).toBe(404);
  });
});

describe("[FR-ASG-04][TC-014] danh sách nộp dành cho giáo viên", () => {
  it("[AC-004-05] có học sinh chưa nộp, người đã nộp bị xóa và điểm qua port, phân trang sau khi lọc", async () => {
    const done = await createUser({ email: "done@demo.com", role: "student", fullName: "Bình" });
    const removed = await createUser({ email: "removed@demo.com", role: "student", fullName: "Chi" });
    await enroll();
    await enroll(done.id, new Date());
    await enroll(removed.id, new Date());
    const assigned = await assign();
    const submittedAt = new Date();
    submissionAttempts = [
      { studentId: student.id, id: randomUUID(), status: "in_progress" },
      { studentId: done.id, id: randomUUID(), status: "submitted", submittedAt, band: 6.5, gradeStatus: "DRAFT" },
    ];
    const url = `${PATH}/${assigned.body.data.id}/submissions`;
    const response = await request(app).get(url).set("Cookie", teacherCookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { studentId: student.id, fullName: "An", attemptId: submissionAttempts[0].id, status: "NOT_SUBMITTED", submittedAt: null, band: null, gradeStatus: null },
      { studentId: done.id, fullName: "Bình", attemptId: submissionAttempts[1].id, status: "SUBMITTED", submittedAt: submittedAt.toISOString(), band: 6.5, gradeStatus: "DRAFT" },
    ]);
    expect((await request(app).get(url).query({ page: 2, pageSize: 1 }).set("Cookie", teacherCookie)).body.pagination.total).toBe(2);
    expect((await request(app).get(url).set("Cookie", studentCookie)).status).toBe(403);
  });
});

describe("[FR-AUTH-03][FR-ASG-01] phạm vi và lưu trữ lớp", () => {
  it("không lộ bài với người chưa đăng nhập, học sinh ngoài lớp hoặc giáo viên khác", async () => {
    const other = await createUser({ email: "other@demo.com", role: "teacher" });
    const otherCookie = await loginCookie(app, other.email);
    const assigned = await assign();
    const url = `${PATH}/${assigned.body.data.id}`;
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(url).set("Cookie", studentCookie)).status).toBe(404);
    expect((await request(app).get(url).set("Cookie", otherCookie)).status).toBe(404);
    expect((await request(app).get(`${url}/submissions`).set("Cookie", otherCookie)).status).toBe(404);
    expect((await assign({}, randomUUID(), otherCookie)).status).toBe(404);
    expect((await assign({}, randomUUID(), studentCookie)).status).toBe(403);
  });

  it("kiểm tra lại quyền trên cả lớp và đề khi replay", async () => {
    const key = randomUUID();
    expect((await assign({}, key)).status).toBe(201);
    const other = await createUser({ email: "other@demo.com", role: "teacher" });
    await prisma.exam.update({ where: { id: examId }, data: { ownerId: other.id } });
    expect((await assign({}, key)).status).toBe(404);
    await prisma.exam.update({ where: { id: examId }, data: { ownerId: teacher.id } });
    await prisma.class.update({ where: { id: classId }, data: { ownerId: other.id } });
    expect((await assign({}, key)).status).toBe(404);
    expect(await prisma.assignment.count()).toBe(1);
  });

  it("giao bài và lưu trữ đồng thời chỉ một thao tác thành công", async () => {
    const archive = request(app).post(`/api/v1/classes/${classId}/archive`).set("Origin", ORIGIN).set("Cookie", teacherCookie);
    const [created, archived] = await Promise.all([assign(), archive]);
    expect([201, 409]).toContain(created.status);
    expect(archived.status).toBe(created.status === 201 ? 409 : 204);
    if (created.status === 201) expect(archived.body.error.code).toBe("CLASS_BUSY");
    else expect(created.body.error.code).toBe("CLASS_ARCHIVED");
  });
});
