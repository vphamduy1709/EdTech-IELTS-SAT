import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, essayChange, MIN, setupAssignment, start, submit } from "../fixtures.js";
import { sync } from "../sync-helpers.js";

describe("[UC-06][US-TAKE-08][FR-TAKE-09][NFR-TIME-02][BR-TAKE-06] ân hạn 30 giây khi đồng bộ (API-29)", () => {
  it("[AC3-US-TAKE-08] accepts a packet received exactly at closeAt (only changes before endsAt), rejects after closeAt", async () => {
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

  it("[AC3-US-TAKE-08] ATTEMPT_CLOSED takes precedence over GRACE_EXPIRED for a submitted attempt", async () => {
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
});
