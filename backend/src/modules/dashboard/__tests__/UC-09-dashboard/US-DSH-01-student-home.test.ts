import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../../app.js";
import { prisma } from "../../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../../test/db.js";
import { emptyAttemptPort, type StudentAttempt } from "../../../assignment/ports.js";

const PATH = "/api/v1/dashboard/student-home";

describe("[UC-09][US-DSH-01][FR-DSH-01] trang chủ học sinh (API-39)", () => {
  it("[TC-225][AC2-US-DSH-01] kiểm tra phiên, vai trò và phạm vi ghi danh kể cả lớp đã lưu trữ", async () => {
    await resetDb();
    const attempts: StudentAttempt[] = [];
    const app = createApp({
      ...emptyAttemptPort,
      listStudentAttempts: async (_user, ids) => attempts.filter(({ assignmentId }) => ids.includes(assignmentId)),
    });
    const teacher = await createUser({ email: "home-teacher@example.com", role: "teacher" });
    const student = await createUser({ email: "home-student@example.com", role: "student" });
    const studentCookie = await loginCookie(app, student.email);
    const teacherCookie = await loginCookie(app, teacher.email);
    expect((await request(app).get(PATH)).status).toBe(401);
    expect((await request(app).get(PATH).set("Cookie", teacherCookie)).status).toBe(403);
    expect((await request(app).get(PATH).set("Cookie", studentCookie)).body).toEqual({
      data: { dueAssignments: [], upcomingSessions: [] },
    });

    const now = Date.now();
    const at = (seconds: number) => new Date(now + seconds * 1_000);
    const makeClass = (name: string, joinCode: string, archived = false) => prisma.class.create({
      data: { name, joinCode, orgId: teacher.orgId, ownerId: teacher.id,
        status: archived ? "archived" : "active", archivedAt: archived ? at(0) : null },
    });
    const active = await makeClass("Lớp của tôi", "ABC234");
    const archived = await makeClass("Đã lưu trữ", "DEF234", true);
    const removed = await makeClass("Đã rời", "GHJ234");
    await prisma.enrollment.createMany({
      data: [
        { classId: active.id, studentId: student.id },
        { classId: archived.id, studentId: student.id },
        { classId: removed.id, studentId: student.id, removedAt: at(0) },
      ],
    });
    const exam = await prisma.exam.create({
      data: { orgId: teacher.orgId, ownerId: teacher.id, title: "Writing", skill: "writing", status: "published" },
    });
    const assign = (classId: string, open: number, due: number) => prisma.assignment.create({
      data: { classId, orgId: teacher.orgId, examId: exam.id, assignedBy: teacher.id,
        opensAt: at(open), dueAt: at(due), durationMinutes: 30 },
    });
    const session = (classId: string, start: number, end: number) => prisma.classSession.create({
      data: { classId, startsAt: at(start), endsAt: at(end),
        meetingUrl: "https://meet.google.com/abc-defg-hij", createdBy: teacher.id },
    });

    const later = await assign(active.id, 600, 1800);
    const earlier = await assign(active.id, -600, 600);
    const grace = await assign(active.id, -600, -2);
    const submitted = await assign(active.id, -600, 900);
    await assign(active.id, -600, -60);
    await assign(archived.id, -600, 900);
    await assign(removed.id, -600, 900);
    attempts.push(
      { id: randomUUID(), assignmentId: grace.id, status: "in_progress", endsAt: at(-2) },
      { id: randomUUID(), assignmentId: submitted.id, status: "submitted", graded: false },
    );
    const lastSession = await session(active.id, 3000, 4500);
    const firstSession = await session(active.id, 900, 2700);
    await session(active.id, -900, -60);
    await session(archived.id, 900, 2700);
    await session(removed.id, 900, 2700);

    const res = await request(app).get(PATH).set("Cookie", studentCookie);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.data.dueAssignments).toMatchObject([
      { id: grace.id, status: "OPEN", canStartOrResume: false, attemptId: attempts[0].id },
      { id: earlier.id, status: "OPEN", canStartOrResume: true, attemptId: null },
      { id: later.id, status: "NOT_OPEN", canStartOrResume: false, attemptId: null },
    ]);
    expect(res.body.data.upcomingSessions).toMatchObject([
      { id: firstSession.id, className: active.name }, { id: lastSession.id, className: active.name },
    ]);
  });
});
