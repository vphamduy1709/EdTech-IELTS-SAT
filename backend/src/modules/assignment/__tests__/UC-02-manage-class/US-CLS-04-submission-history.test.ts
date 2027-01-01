import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createUser } from "../../../../test/db.js";
import { PATH, app, teacherCookie, submissionAttempts, assign, enroll, setupAssignmentTest } from "../helpers.js";

setupAssignmentTest();

describe("[UC-02][US-CLS-04][FR-CLS-04] danh sách nộp sau khi xóa học sinh", () => {
  it("[TC-105][AC1-US-CLS-04] giữ bài và điểm của học sinh đã nộp rồi bị xóa, bỏ người bị xóa khi chưa nộp", async () => {
    const done = await createUser({ email: "done@demo.com", role: "student", fullName: "Bình" });
    const removed = await createUser({ email: "removed@demo.com", role: "student", fullName: "Chi" });
    await enroll(done.id, new Date());
    await enroll(removed.id, new Date());
    const assigned = await assign();
    const submittedAt = new Date();
    submissionAttempts.push({ studentId: done.id, id: randomUUID(), status: "submitted", submittedAt, band: 6.5, gradeStatus: "DRAFT" });
    const url = `${PATH}/${assigned.body.data.id}/submissions`;
    const response = await request(app).get(url).set("Cookie", teacherCookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { studentId: done.id, fullName: "Bình", attemptId: submissionAttempts[0].id, status: "SUBMITTED", submittedAt: submittedAt.toISOString(), band: 6.5, gradeStatus: "DRAFT" },
    ]);
    expect((await request(app).get(url).query({ page: 2, pageSize: 1 }).set("Cookie", teacherCookie)).body.pagination.total).toBe(1);
  });
});
