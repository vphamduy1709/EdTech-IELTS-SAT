import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, essayChange, MIN, setupAssignment, start, submit } from "../fixtures.js";
import { sync } from "../sync-helpers.js";

describe("[UC-06][US-TAKE-08][FR-TAKE-09][NFR-TIME-02][BR-TAKE-06] ân hạn 30 giây khi đồng bộ (API-29)", () => {
  it("[TC-195][AC3-US-TAKE-08] accepts a packet received exactly at closeAt (only changes before endsAt), rejects after closeAt", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0, durationMinutes: 40 });
    const session = (await start(s)).body.data;
    const essay = s.questionIds.essay;

    s.time.set(at(t0, 40, 30)); // đúng closeAt: vẫn nhận (receipt inclusive)
    const inGrace = await sync(s, session.attemptId, [
      essayChange(session.anchorToken, essay, 39 * MIN + 50_000, "at 10:39:50", 1),
      essayChange(session.anchorToken, essay, 40 * MIN + 10_000, "at 10:40:10", 2),
    ]);
    expect(inGrace.status).toBe(200);
    expect(inGrace.body.data.anchorToken).toBeNull(); // hết giờ sửa → không phát anchor mới
    expect(inGrace.body.data.outcomes.map((o: { status: string; code: string | null }) => [o.status, o.code]))
      .toEqual([["APPLIED", null], ["REJECTED", "CHANGE_AFTER_CUTOFF"]]);

    s.time.set(at(t0, 40, 30, 1));
    const late = await sync(s, session.attemptId, [essayChange(session.anchorToken, essay, 39 * MIN, "late packet", 3)]);
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe("GRACE_EXPIRED");
    const row = await prisma.attemptAnswer.findFirstOrThrow({ where: { attemptId: session.attemptId } });
    expect(row.response).toMatchObject({ text: "at 10:39:50" });
  });

  it("[TC-196][AC3-US-TAKE-08] ATTEMPT_CLOSED takes precedence over GRACE_EXPIRED for a submitted attempt", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    await submit(s, session.attemptId);
    s.time.set(at(t0, 200));
    const res = await sync(s, session.attemptId, []);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ATTEMPT_CLOSED");
  });

  it("[TC-194][AC2-US-TAKE-08] accepts the automatic submission at 10:40:20 and keeps only changes made before 10:40:00", async () => {
    const t0 = baseTime(); // "10:00"
    const s = await setupAssignment({ skill: "writing", t0, durationMinutes: 40 });
    const session = (await start(s)).body.data;
    const anchor = session.anchorToken;
    const essay = s.questionIds.essay;

    s.time.set(at(t0, 40, 20)); // trong ân hạn: change tạo trước 10:40 vẫn được nhận
    const res = await submit(s, session.attemptId, {
      submissionType: "AUTO",
      changes: [
        essayChange(anchor, essay, 39 * MIN, "written at 10:39", 1),
        essayChange(anchor, essay, 40 * MIN, "written exactly at 10:40", 2),
        essayChange(anchor, essay, 40 * MIN + 10_000, "written at 10:40:10", 3),
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      attemptId: session.attemptId,
      submittedAt: at(t0, 40, 20).toISOString(),
      submissionType: "AUTO",
      submitSource: "CLIENT_TIMEOUT",
      result: { attemptId: session.attemptId, skill: "WRITING", status: "SUBMITTED" },
    });
    const canonical = {
      questionId: essay, value: "written at 10:39", markedForReview: false,
      clientTs: at(t0, 39).toISOString(), clientSeq: 1, serverUpdatedAt: at(t0, 40, 20).toISOString(),
    };
    expect(res.body.data.outcomes).toEqual([
      { clientId: expect.any(String), clientSeq: 1, questionId: essay, status: "APPLIED", code: null, canonical },
      { clientId: expect.any(String), clientSeq: 2, questionId: essay, status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical },
      { clientId: expect.any(String), clientSeq: 3, questionId: essay, status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical },
    ]);
    const saved = await prisma.attemptAnswer.findMany();
    expect(saved).toHaveLength(1);
    expect(saved[0].response).toEqual({ text: "written at 10:39", word_count: 3 });
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } });
    expect(attempt).toMatchObject({ status: "submitted", submitSource: "client_timeout", resultStatus: "pending" });
  });
});
