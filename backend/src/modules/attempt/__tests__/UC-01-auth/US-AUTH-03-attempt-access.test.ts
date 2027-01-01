import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { baseTime, ORIGIN, setupAssignment, start, status } from "../fixtures.js";

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền truy cập lượt làm bài", () => {
  it("[TC-080][AC1-US-AUTH-03] requires a Student session, enrollment, ownership and a trusted Origin", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    const url = `/api/v1/assignments/${s.assignmentId}/attempts`;
    expect((await request(s.app).post(url).set("Origin", ORIGIN).send({ operationKey: "k" })).status).toBe(401);
    expect((await start(s, s.teacherCookie)).status).toBe(403);
    expect((await start(s, s.outsiderCookie)).status).toBe(404);
    const noOrigin = await request(s.app).post(url).set("Cookie", s.cookie).send({ operationKey: "k" });
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.error.code).toBe("CSRF_REJECTED");
    const invalid = await request(s.app).post(url).set("Origin", ORIGIN).set("Cookie", s.cookie).send({});
    expect(invalid.status).toBe(422);

    const { attemptId } = (await start(s)).body.data;
    expect((await status(s, attemptId, s.outsiderCookie)).status).toBe(404);
    expect((await status(s, attemptId, s.teacherCookie)).status).toBe(403);
    expect((await status(s, "not-a-uuid")).status).toBe(404);

    // Học sinh bị xóa khỏi lớp mất quyền với Attempt (BR-AUTH).
    await prisma.enrollment.updateMany({ data: { removedAt: new Date() } });
    expect((await status(s, attemptId)).status).toBe(404);
  });
});
