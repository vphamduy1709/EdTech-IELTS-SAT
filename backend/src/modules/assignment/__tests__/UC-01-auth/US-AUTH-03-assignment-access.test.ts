import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { createUser, loginCookie } from "../../../../test/db.js";
import { PATH, app, teacher, studentCookie, classId, examId, assign, setupAssignmentTest } from "../helpers.js";

setupAssignmentTest();

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền truy cập bài được giao", () => {
  it("[TC-080][AC1-US-AUTH-03] không lộ bài với người chưa đăng nhập hoặc học sinh ngoài lớp", async () => {
    const assigned = await assign();
    const url = `${PATH}/${assigned.body.data.id}`;
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).get(url).set("Cookie", studentCookie)).status).toBe(404);
    expect((await assign({}, randomUUID(), studentCookie)).status).toBe(403);
  });

  it("[TC-082][AC2-US-AUTH-03] từ chối giáo viên khác mở bài giao, danh sách nộp hoặc giao đề", async () => {
    const other = await createUser({ email: "other@demo.com", role: "teacher" });
    const otherCookie = await loginCookie(app, other.email);
    const assigned = await assign();
    const url = `${PATH}/${assigned.body.data.id}`;
    expect((await request(app).get(url).set("Cookie", otherCookie)).status).toBe(404);
    expect((await request(app).get(`${url}/submissions`).set("Cookie", otherCookie)).status).toBe(404);
    expect((await assign({}, randomUUID(), otherCookie)).status).toBe(404);
  });

  it("[TECH] kiểm tra lại quyền trên cả lớp và đề khi replay", async () => {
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
});
