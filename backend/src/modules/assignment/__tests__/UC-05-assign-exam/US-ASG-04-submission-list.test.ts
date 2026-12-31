import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createUser } from "../../../../test/db.js";
import {
  PATH,
  app,
  student,
  teacherCookie,
  studentCookie,
  submissionAttempts,
  assign,
  enroll,
  setupAssignmentTest,
} from "../helpers.js";

setupAssignmentTest();

describe("[UC-05][US-ASG-04][FR-ASG-04] danh sách nộp dành cho giáo viên", () => {
  it("[TC-014][AC1-US-ASG-04] có học sinh chưa nộp, người đã nộp bị xóa và điểm qua port, phân trang sau khi lọc", async () => {
    const done = await createUser({ email: "done@demo.com", role: "student", fullName: "Bình" });
    const removed = await createUser({ email: "removed@demo.com", role: "student", fullName: "Chi" });
    await enroll();
    await enroll(done.id, new Date());
    await enroll(removed.id, new Date());
    const assigned = await assign();
    const submittedAt = new Date();
    submissionAttempts.push(
      { studentId: student.id, id: randomUUID(), status: "in_progress" },
      { studentId: done.id, id: randomUUID(), status: "submitted", submittedAt, band: 6.5, gradeStatus: "DRAFT" },
    );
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
