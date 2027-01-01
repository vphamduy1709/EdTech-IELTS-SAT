import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../../shared/db/prisma.js";
import { createUser, loginCookie } from "../../../../../test/db.js";
import { ORIGIN } from "../../../../attempt/__tests__/fixtures.js";
import { processNextJob } from "../../ai.worker.js";
import { aiFixture } from "../ai-helpers.js";

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền dùng gợi ý AI", () => {
  it("[TC-082][AC2-US-AUTH-03] enforces session, role, ownership, Origin and body", async () => {
    const { s, app, ask, poll, attemptId, deps } = await aiFixture();
    const { jobId } = (await ask("owner").expect(202)).body.data;
    await processNextJob(deps);
    const other = await createUser({ role: "teacher", email: "another@demo.com" });
    const foreign = await loginCookie(app, other.email);
    await ask(undefined, "").expect(401);
    await ask(undefined, s.cookie).expect(403);
    await poll(jobId, s.cookie).expect(403);
    await ask(undefined, foreign).expect(404);
    await poll(jobId, foreign).expect(404);
    expect((await ask().unset("Origin").expect(403)).body.error.code).toBe("CSRF_REJECTED");
    await ask("").expect(422);
    await request(app).post(`/api/v1/attempts/${attemptId}/ai-suggestions`)
      .set("Cookie", s.teacherCookie).set("Origin", ORIGIN).send({ operationKey: "x", model: "y" }).expect(422);
    await prisma.class.update({ where: { id: s.classId }, data: { ownerId: other.id } });
    await ask("owner").expect(404); // replay cũng kiểm lại quyền
    await poll(jobId).expect(404);
  });
});
