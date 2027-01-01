import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { baseTime, essayChange, ORIGIN, setupAssignment, start } from "../fixtures.js";
import { sync } from "../sync-helpers.js";

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền gọi API đồng bộ", () => {
  it("[TC-080][AC1-US-AUTH-03] requires a Student session, ownership, a trusted Origin and a valid body", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    const url = `/api/v1/attempts/${session.attemptId}/sync`;
    const body = { operationKey: "k", changes: [] };

    expect((await request(s.app).post(url).set("Origin", ORIGIN).send(body)).status).toBe(401);
    expect((await sync(s, session.attemptId, [], "k", s.teacherCookie)).status).toBe(403);
    expect((await sync(s, session.attemptId, [], "k", s.outsiderCookie)).status).toBe(404);
    expect((await sync(s, randomUUID(), [])).status).toBe(404);

    const noOrigin = await request(s.app).post(url).set("Cookie", s.cookie).send(body);
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.error.code).toBe("CSRF_REJECTED");
    const badOrigin = await request(s.app).post(url).set("Origin", "https://evil.example").set("Cookie", s.cookie).send(body);
    expect(badOrigin.status).toBe(403);

    for (const invalid of [{}, { operationKey: "k" }, { ...body, extra: true }, { ...body, remainingTime: 100 },
      { operationKey: "k", changes: [{ ...essayChange(session.anchorToken, s.questionIds.essay, -1, "x") }] }]) {
      const res = await request(s.app).post(url).set("Origin", ORIGIN).set("Cookie", s.cookie).send(invalid);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect(await prisma.idempotencyKey.count({ where: { operation: "API-29" } })).toBe(0);
  });

  it("[TC-080][AC1-US-AUTH-03] a student removed from the class can no longer sync (404)", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    await prisma.enrollment.updateMany({ where: { studentId: s.student.id }, data: { removedAt: new Date() } });
    const res = await sync(s, session.attemptId, []);
    expect(res.status).toBe(404);
  });
});
