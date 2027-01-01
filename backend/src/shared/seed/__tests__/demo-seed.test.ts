import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { findPublishErrors } from "../../../modules/exam/exam.publish.js";
import { prisma } from "../../db/prisma.js";
import { loginCookie, resetDb } from "../../../test/db.js";
import {
  DEMO_DEFAULT_PASSWORD,
  DEMO_EXAMS,
  DEMO_STUDENTS,
  DEMO_TEACHER,
  seedDemoData,
} from "../demo-seed.js";

describe("[NFR-DEP-01] Demo data seed script", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("[TC-035] seeds 1 teacher, 2 classes, 15 students, and 3 valid exams idempotently on a fresh database", async () => {
    const first = await seedDemoData(prisma);
    expect(first.teacherCount).toBe(1);
    expect(first.studentCount).toBe(15);
    expect(first.classCount).toBe(2);
    expect(first.examCount).toBe(3);

    // Chạy lại lần 2 phải idempotent, không trùng bản ghi và không lỗi.
    await seedDemoData(prisma);

    const [teachers, students, classes, exams, assignments, sessions] = await Promise.all([
      prisma.orgMember.count({ where: { role: "teacher" } }),
      prisma.orgMember.count({ where: { role: "student" } }),
      prisma.class.count(),
      prisma.exam.count(),
      prisma.assignment.count(),
      prisma.classSession.count(),
    ]);

    expect(teachers).toBe(1);
    expect(students).toBe(15);
    expect(classes).toBe(2);
    expect(exams).toBe(3);
    expect(assignments).toBe(4);
    expect(sessions).toBe(4);

    // Mọi học sinh demo đều được ghi danh ít nhất 1 lớp.
    const distinctEnrolledStudents = await prisma.enrollment.findMany({
      distinct: ["studentId"],
      select: { studentId: true },
    });
    expect(distinctEnrolledStudents).toHaveLength(15);
  });

  it("[TC-035] produces demo accounts and exams that work end-to-end through the HTTP API", async () => {
    await seedDemoData(prisma);
    const app = createApp();

    const healthRes = await request(app).get("/health");
    expect(healthRes.status).toBe(200);

    // Giáo viên demo đăng nhập và xem đủ 2 lớp + 3 đề hợp lệ.
    const teacherCookie = await loginCookie(app, DEMO_TEACHER.email, DEMO_DEFAULT_PASSWORD);

    const classesRes = await request(app).get("/api/v1/classes").set("Cookie", teacherCookie);
    expect(classesRes.status).toBe(200);
    expect(classesRes.body.data).toHaveLength(2);

    const examsRes = await request(app).get("/api/v1/exams").set("Cookie", teacherCookie);
    expect(examsRes.status).toBe(200);
    expect(examsRes.body.data).toHaveLength(3);

    for (const examId of [DEMO_EXAMS.reading1.id, DEMO_EXAMS.writing1.id, DEMO_EXAMS.reading2.id]) {
      const detailRes = await request(app).get(`/api/v1/exams/${examId}`).set("Cookie", teacherCookie);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.status).toBe("PUBLISHED");
      expect(findPublishErrors(detailRes.body.data)).toEqual([]);
    }

    // Học sinh demo đăng nhập và thấy bài tập được giao.
    const studentCookie = await loginCookie(app, DEMO_STUDENTS[0].email, DEMO_DEFAULT_PASSWORD);
    const assignmentsRes = await request(app).get("/api/v1/assignments").set("Cookie", studentCookie);
    expect(assignmentsRes.status).toBe(200);
    expect(assignmentsRes.body.data.length).toBeGreaterThanOrEqual(2);
  });
});
