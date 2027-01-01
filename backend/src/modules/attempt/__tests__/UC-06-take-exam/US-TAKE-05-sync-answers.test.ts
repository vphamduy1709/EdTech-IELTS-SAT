import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, essayChange, MIN, OPTION_A, OPTION_B, readingChange, setupAssignment, start, status, submit } from "../fixtures.js";
import { sync, DEVICE_1, DEVICE_2 } from "../sync-helpers.js";

/** Không có khóa nào chứa đáp án/kết quả chấm ở bất kỳ độ sâu nào của response (NFR-SEC-02). */
function assertNoAnswerKeys(value: unknown, path = "$"): void {
  const forbidden = ["answer", "key", "correct", "iscorrect", "score", "accepted", "explanation", "correctoptionid", "correctvalue"];
  if (Array.isArray(value)) value.forEach((v, i) => assertNoAnswerKeys(v, `${path}[${i}]`));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      expect(forbidden, `${path}.${k}`).not.toContain(k.toLowerCase());
      assertNoAnswerKeys(v, `${path}.${k}`);
    }
  }
}

describe("[UC-06][US-TAKE-05][FR-TAKE-06][NFR-REL-03] đồng bộ câu trả lời (API-29)", () => {
  it("[TC-174][AC4-US-TAKE-05] applies a batch, returns the SyncAck after commit with a fresh anchor and persists the review flag", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const res = await sync(s, session.attemptId, [
      readingChange(session.anchorToken, s.questionIds.mcq, 2 * MIN, OPTION_A, 1, false, DEVICE_1),
      readingChange(session.anchorToken, s.questionIds.tfng, 3 * MIN, "NOT_GIVEN", 2, true, DEVICE_1),
    ]);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    const ack = res.body.data;
    expect(Object.keys(ack).sort()).toEqual(
      ["anchorToken", "attemptId", "closeAt", "endsAt", "outcomes", "serverNow", "startedAt"],
    );
    expect(ack).toMatchObject({
      attemptId: session.attemptId, startedAt: session.startedAt, endsAt: session.endsAt, closeAt: session.closeAt,
      serverNow: at(t0, 5).toISOString(),
    });
    expect(ack.anchorToken).toEqual(expect.any(String));
    expect(ack.anchorToken).not.toBe(session.anchorToken);
    expect(ack.outcomes).toEqual([
      {
        clientId: DEVICE_1, clientSeq: 1, questionId: s.questionIds.mcq, status: "APPLIED", code: null,
        canonical: {
          questionId: s.questionIds.mcq, value: OPTION_A, markedForReview: false,
          clientTs: at(t0, 2).toISOString(), clientSeq: 1, serverUpdatedAt: at(t0, 5).toISOString(),
        },
      },
      {
        clientId: DEVICE_1, clientSeq: 2, questionId: s.questionIds.tfng, status: "APPLIED", code: null,
        canonical: {
          questionId: s.questionIds.tfng, value: "NOT_GIVEN", markedForReview: true,
          clientTs: at(t0, 3).toISOString(), clientSeq: 2, serverUpdatedAt: at(t0, 5).toISOString(),
        },
      },
    ]);
    assertNoAnswerKeys(res.body);
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } });
    expect(attempt.lastSyncedAt).toEqual(at(t0, 5));
    expect(attempt.status).toBe("in_progress");

    // Reload: API-31 trả đúng câu trả lời và cờ Xem lại đã đồng bộ (FR-TAKE-07, FR-TAKE-10).
    const view = (await status(s, session.attemptId)).body.data;
    expect(view.answers).toHaveLength(2);
    expect(view.answers.find((a: { questionId: string }) => a.questionId === s.questionIds.tfng))
      .toMatchObject({ value: "NOT_GIVEN", markedForReview: true });
  });

  it("[TC-172][AC3-US-TAKE-05] rejects invalid changes individually while valid changes in the same batch are written", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const res = await sync(s, session.attemptId, [
      readingChange(session.anchorToken, s.questionIds.mcq, MIN, randomUUID(), 1),
      readingChange(session.anchorToken, randomUUID(), MIN, OPTION_A, 2),
      readingChange(session.anchorToken, s.questionIds.tfng, 6 * MIN, "TRUE", 3),
      readingChange("v1.forged.token", s.questionIds.tfng, MIN, "TRUE", 4),
      readingChange(session.anchorToken, s.questionIds.gap, MIN, "the bridge", 5),
    ]);
    expect(res.status).toBe(200);
    expect(res.body.data.outcomes.map((o: { status: string; code: string | null }) => [o.status, o.code])).toEqual([
      ["REJECTED", "INVALID_ANSWER"], ["REJECTED", "INVALID_ANSWER"], ["REJECTED", "FUTURE_TIMESTAMP"],
      ["REJECTED", "INVALID_ANCHOR"], ["APPLIED", null],
    ]);
    expect(res.body.data.outcomes[1].canonical).toBeNull();
    expect(await prisma.attemptAnswer.count({ where: { attemptId: session.attemptId } })).toBe(1);
  });

  it("[TECH] an empty batch is valid and only returns a fresh anchor (contract SyncInput has no minItems)", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 1));
    const res = await sync(s, session.attemptId, []);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ outcomes: [], serverNow: at(t0, 1).toISOString(), anchorToken: expect.any(String) });
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } });
    expect(attempt.lastSyncedAt).toBeNull();
  });

  it("[TC-175][AC5-US-TAKE-05] retry with the same operationKey does not write again and returns the stored outcomes with the latest canonical", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const batch = [readingChange(session.anchorToken, s.questionIds.mcq, 2 * MIN, OPTION_A, 1, false, DEVICE_1)];
    const first = await sync(s, session.attemptId, batch, "sync-1");
    expect(first.body.data.outcomes[0].status).toBe("APPLIED");

    s.time.set(at(t0, 6));
    await sync(s, session.attemptId, [readingChange(session.anchorToken, s.questionIds.mcq, 4 * MIN, OPTION_B, 1, false, DEVICE_2)]);

    s.time.set(at(t0, 7));
    const replay = await sync(s, session.attemptId, batch, "sync-1");
    expect(replay.status).toBe(200);
    const out = replay.body.data;
    expect(out.serverNow).toBe(at(t0, 7).toISOString());
    expect(out.anchorToken).toEqual(expect.any(String));
    expect(out.anchorToken).not.toBe(first.body.data.anchorToken);
    // Status đã ghi giữ nguyên (APPLIED), canonical là dòng mới nhất (máy 2).
    expect(out.outcomes).toEqual([{
      ...first.body.data.outcomes[0],
      canonical: expect.objectContaining({ value: OPTION_B, clientTs: at(t0, 4).toISOString() }),
    }]);
    const row = await prisma.attemptAnswer.findFirstOrThrow({ where: { attemptId: session.attemptId } });
    expect(row.response).toEqual({ choice: "B" });

    const conflict = await sync(s, session.attemptId, [], "sync-1");
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("[TECH] replay after the attempt is closed returns 409 ATTEMPT_CLOSED", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const batch = [essayChange(session.anchorToken, s.questionIds.essay, MIN, "text")];
    expect((await sync(s, session.attemptId, batch, "sync-closed")).status).toBe(200);
    expect((await submit(s, session.attemptId)).status).toBe(200);
    const replay = await sync(s, session.attemptId, batch, "sync-closed");
    expect(replay.status).toBe(409);
    expect(replay.body.error.code).toBe("ATTEMPT_CLOSED");
  });
});
