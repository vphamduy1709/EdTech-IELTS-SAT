import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, OPTION_A, setupAssignment, start, status } from "../fixtures.js";

describe("[UC-06][US-TAKE-06][FR-TAKE-07] mở lại lượt đang làm (API-28, API-31)", () => {
  it("[TC-181][AC2-US-TAKE-06] resume returns 200 with the same attempt, original times, saved answers and a fresh anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const first = (await start(s)).body.data;
    await prisma.attemptAnswer.create({
      data: {
        attemptId: first.attemptId, questionId: s.questionIds.mcq, response: { choice: "A" }, flagged: true,
        clientTs: at(t0, 1), clientSeq: 1, serverUpdatedAt: at(t0, 1, 1),
      },
    });
    s.time.set(at(t0, 20));
    const res = await start(s);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      attemptId: first.attemptId, startedAt: first.startedAt, endsAt: first.endsAt,
      serverNow: at(t0, 20).toISOString(), resumed: true,
      answers: [{
        questionId: s.questionIds.mcq, value: OPTION_A, markedForReview: true,
        clientTs: at(t0, 1).toISOString(), clientSeq: 1, serverUpdatedAt: at(t0, 1, 1).toISOString(),
      }],
    });
    expect(res.body.data.anchorToken).not.toBe(first.anchorToken);
    expect(await prisma.attempt.count()).toBe(1);
  });

  it("[TC-181][AC2-US-TAKE-06] concurrent first starts create exactly one attempt (one 201, one 200)", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    const results = await Promise.all([start(s), start(s), start(s)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(new Set(results.map((r) => r.body.data.attemptId)).size).toBe(1);
    expect(await prisma.attempt.count()).toBe(1);
  });

  it("[TC-021][AC1-US-TAKE-06] in progress: answers, canEdit and anchor before endsAt; in grace: no edit, no anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const open = await status(s, session.attemptId);
    expect(open.status).toBe(200);
    expect(open.body.data).toMatchObject({
      attemptId: session.attemptId, status: "IN_PROGRESS", resultStatus: "PENDING", canEdit: true,
      submittedAt: null, submissionType: null, submitSource: null, serverNow: at(t0, 5).toISOString(), answers: [],
    });
    expect(open.body.data.anchorToken).toEqual(expect.any(String));
    expect(open.body.data).not.toHaveProperty("result");

    s.time.set(at(t0, 40, 10));
    const grace = (await status(s, session.attemptId)).body.data;
    expect(grace).toMatchObject({ status: "IN_PROGRESS", canEdit: false, anchorToken: null });
  });
});
