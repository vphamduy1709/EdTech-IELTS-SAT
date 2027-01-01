import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  ORIGIN,
  app,
  teacherCookie,
  studentCookie,
  studentId,
  createClassAs,
  joinAs,
  appWithPorts,
  setupClassroomTest,
} from "../helpers.js";

setupClassroomTest();

describe("[UC-02][US-CLS-04][FR-CLS-04] danh sách và xóa học sinh", () => {
  it("[TC-103][AC1-US-CLS-04] removes a student by soft delete (204, repeat 204), hides email in the roster and audits", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);

    const roster = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", teacherCookie);
    expect(roster.body.data[0]).toEqual({ studentId, fullName: "Học sinh A", joinedAt: expect.any(String) });

    const del = () =>
      request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);
    expect((await del()).status).toBe(204);
    expect((await del()).status).toBe(204);

    const row = await prisma.enrollment.findFirstOrThrow({ where: { classId: cls.id } });
    expect(row.removedAt).not.toBeNull();
    expect(await prisma.auditLog.count({ where: { action: "class.student.remove" } })).toBe(1);

    const after = await request(app).get(`/api/v1/classes/${cls.id}/students`).set("Cookie", teacherCookie);
    expect(after.body.data).toHaveLength(0);
  });

  it("[TC-104][AC1-US-CLS-04] hides the class from a removed student", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    await request(app).delete(`/api/v1/classes/${cls.id}/students/${studentId}`).set("Origin", ORIGIN).set("Cookie", teacherCookie);

    const get = await request(app).get(`/api/v1/classes/${cls.id}`).set("Cookie", studentCookie);
    expect(get.status).toBe(404);
  });

  it("[TC-106][AC2-US-CLS-04] returns 409 ACTIVE_ATTEMPT_EXISTS when the student still has an open attempt", async () => {
    const cls = await createClassAs("IELTS 7.0");
    await joinAs(studentCookie, cls.joinCode);
    const res = await request(appWithPorts({ hasOpenWork: async () => false, hasOpenAttempt: async () => true }))
      .delete(`/api/v1/classes/${cls.id}/students/${studentId}`)
      .set("Origin", ORIGIN)
      .set("Cookie", teacherCookie);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ACTIVE_ATTEMPT_EXISTS");
  });
});
