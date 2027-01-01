import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  app, base, cls, cookie, endsAt, expectTeacherOnly, seedScores, setupDashboardTest, startedAt, submittedAt, teacher,
} from "../helpers.js";

setupDashboardTest();

describe("[UC-09][US-DSH-02][FR-DSH-02] dashboard lớp (API-40)", () => {
  it("[TC-226][AC1-US-DSH-02] gộp ghi danh hiện tại với lượt đã nộp và chỉ tính band đã công bố", async () => {
    const { writing, reading, other, empty } = await seedScores();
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
  });

  it("[TC-037][AC1-US-DSH-02][NFR-PERF-04] trả thống kê 50 học sinh × 20 bài dưới một giây ở local", async () => {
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

  it("[TC-227][AC2-US-DSH-02] từ chối khách, học sinh, giáo viên khác và khi tính năng đang tắt", async () => {
    await expectTeacherOnly("dashboard");
  });
});
