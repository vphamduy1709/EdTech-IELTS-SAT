import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, ORIGIN, setupAssignment, start, submit, type Setup } from "../fixtures.js";

const archive = (s: Setup) => request(s.app).post(`/api/v1/classes/${s.classId}/archive`)
  .set("Origin", ORIGIN).set("Cookie", s.teacherCookie);

/** Đưa deadline về quá khứ để bài giao không còn mở. */
const passDeadline = (s: Setup) => prisma.assignment.update({
  where: { id: s.assignmentId }, data: { dueAt: new Date(Date.now() - 60_000) },
});

async function expectStillActive(s: Setup) {
  expect(await prisma.class.findUniqueOrThrow({ where: { id: s.classId } })).toMatchObject({ status: "active", archivedAt: null });
}

describe("[UC-02][US-CLS-01][FR-CLS-01][BR-CLS-02] lưu trữ lớp đã có bài giao và lượt làm", () => {
  it("[TC-273][AC4-US-CLS-01] archived class cannot start (409 CLASS_ARCHIVED)", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    await prisma.class.update({ where: { id: s.classId }, data: { status: "archived", archivedAt: new Date() } });
    const res = await start(s);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_ARCHIVED");
  });

  it("[TC-091][AC2-US-CLS-01] archives a class with submitted work: hidden from students, code invalid, old work and results still readable", async () => {
    const s = await setupAssignment({ skill: "writing", t0: baseTime() });
    const { attemptId } = (await start(s)).body.data;
    expect((await submit(s, attemptId)).status).toBe(200);
    await passDeadline(s);
    await archive(s).expect(204);

    const list = await request(s.app).get("/api/v1/classes").set("Cookie", s.cookie).expect(200);
    expect(list.body.data).toEqual([]);
    const preview = await request(s.app).post("/api/v1/classes/join-preview")
      .set("Origin", ORIGIN).set("Cookie", s.outsiderCookie).send({ code: "ABC123" });
    expect(preview.status).toBe(404);
    expect(preview.body.error.code).toBe("INVALID_JOIN_CODE");

    const result = await request(s.app).get(`/api/v1/attempts/${attemptId}/result`).set("Cookie", s.cookie).expect(200);
    expect(result.body.data).toEqual({ attemptId, skill: "WRITING", status: "SUBMITTED" });
    const submissions = await request(s.app).get(`/api/v1/assignments/${s.assignmentId}/submissions`)
      .set("Cookie", s.teacherCookie).expect(200);
    expect(submissions.body.data).toMatchObject([{ attemptId, status: "SUBMITTED" }]);
    await request(s.app).get(`/api/v1/attempts/${attemptId}/writing-work`).set("Cookie", s.teacherCookie).expect(200);
  });

  it("[TC-092][AC3-US-CLS-01] refuses to archive while an attempt is still open, even after the deadline", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    await start(s);
    await passDeadline(s);
    const res = await archive(s);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_BUSY");
    await expectStillActive(s);
  });

  it("[TC-093][AC3-US-CLS-01] refuses to archive while an assignment has not reached its deadline", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, dueAt: at(t0, 120) });
    const res = await archive(s);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_BUSY");
    await expectStillActive(s);
  });
});
