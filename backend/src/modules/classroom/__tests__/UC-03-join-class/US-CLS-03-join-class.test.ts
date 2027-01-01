import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  ORIGIN,
  app,
  teacherCookie,
  studentCookie,
  studentId,
  teacherId,
  post,
  createClassAs,
  joinAs,
  setupClassroomTest,
} from "../helpers.js";

setupClassroomTest();

describe("[UC-03][US-CLS-03][FR-CLS-03] tham gia lớp bằng mã", () => {
  it("[TC-006][AC1-US-CLS-03] previews only class name and teacher name, ignoring code case", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const res = await post("/api/v1/classes/join-preview", studentCookie).send({ code: cls.joinCode.toLowerCase() });

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ className: "IELTS 7.0", teacherName: "Cô Lan" });
  });

  it("[TC-102][AC3-US-CLS-03] returns 200 JoinResult; the second join reports alreadyJoined with one row", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const first = await joinAs(studentCookie, cls.joinCode);
    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({ alreadyJoined: false, enrollmentId: expect.any(String) });
    expect(first.body.data.class).toEqual({
      id: cls.id,
      teacherId,
      name: "IELTS 7.0",
      description: "Mô tả",
      targetBand: 7,
      archivedAt: null,
    });

    const second = await joinAs(studentCookie, cls.joinCode);
    expect(second.status).toBe(200);
    expect(second.body.data.alreadyJoined).toBe(true);
    expect(second.body.data.enrollmentId).toBe(first.body.data.enrollmentId);
    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
  });

  it("[TC-098][AC1-US-CLS-03] lets a student join several classes without seeing join codes", async () => {
    const a = await createClassAs("Lớp A");
    const b = await createClassAs("Lớp B");
    await joinAs(studentCookie, a.joinCode);
    await joinAs(studentCookie, b.joinCode);

    const list = await request(app).get("/api/v1/classes").set("Cookie", studentCookie);
    expect(list.body.data).toHaveLength(2);
    expect(list.body.pagination).toEqual({ page: 1, pageSize: 50, total: 2 });
    expect(list.body.data[0]).not.toHaveProperty("joinCode");
  });

  it("[TC-099][AC1-US-CLS-03] reactivates the old enrollment row after removal instead of creating a second one", async () => {
    const cls = await createClassAs("IELTS 7.0");
    const first = await joinAs(studentCookie, cls.joinCode);
    await request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);

    const rejoin = await joinAs(studentCookie, cls.joinCode);
    expect(rejoin.status).toBe(200);
    expect(rejoin.body.data).toMatchObject({ alreadyJoined: false, enrollmentId: first.body.data.enrollmentId });
    expect(await prisma.enrollment.count({ where: { studentId } })).toBe(1);
    const row = await prisma.enrollment.findFirstOrThrow({ where: { studentId } });
    expect(row.removedAt).toBeNull();
  });

  it("[TC-100][AC2-US-CLS-03] returns 404 INVALID_JOIN_CODE for unknown codes and 422 for the old joinCode field", async () => {
    const res = await joinAs(studentCookie, "ZZZZZZ");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("INVALID_JOIN_CODE");
    expect(await prisma.enrollment.count()).toBe(0);

    const legacy = await post("/api/v1/classes/join", studentCookie).send({ joinCode: "ZZZZZZ" });
    expect(legacy.status).toBe(422);
  });
});
