import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { assignmentState } from "../../assignment.state.js";
import {
  PATH,
  app,
  student,
  studentCookie,
  classId,
  studentAttempts,
  assign,
  enroll,
  setupAssignmentTest,
} from "../helpers.js";

setupAssignmentTest();

describe("[UC-05][US-ASG-03][FR-ASG-03] năm trạng thái bài được giao", () => {
  it("[TC-152][AC1-US-ASG-03] dùng biên giờ mở/deadline inclusive và không resume sau endsAt kể cả trong grace", () => {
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

  it("[TC-013][AC1-US-ASG-03] đọc SUBMITTED/GRADED qua port, lớp archive chỉ còn bài đã nộp và xóa ghi danh mất quyền", async () => {
    const submitted = await assign();
    const graded = await assign();
    await assign();
    await enroll();
    studentAttempts.push(...[submitted, graded].map((res, index) => ({
      id: randomUUID(), assignmentId: res.body.data.id, status: "submitted", graded: index === 1,
    })));
    await prisma.class.update({ where: { id: classId }, data: { status: "archived" } });
    const response = await request(app).get(PATH).set("Cookie", studentCookie);
    expect(response.body.data.map((row: { status: string }) => row.status).sort()).toEqual(["GRADED", "SUBMITTED"]);
    expect(response.body.data.every((row: { canStartOrResume: boolean }) => !row.canStartOrResume)).toBe(true);
    await prisma.enrollment.updateMany({ where: { classId, studentId: student.id }, data: { removedAt: new Date() } });
    expect((await request(app).get(`${PATH}/${submitted.body.data.id}`).set("Cookie", studentCookie)).status).toBe(404);
  });
});
