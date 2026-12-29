import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import {
  at, baseTime, essayChange, MIN, OPTION_A, OPTION_B, ORIGIN, readingChange, setupAssignment, start, status, submit,
  type Setup,
} from "./fixtures.js";

/**
 * API-29 POST /attempts/{attemptId}/sync trên DB thật (specs/006 T019–T020, API contract v1.1.1 §7.2, SEQ-12).
 * Các TC E2E TC-019..021 (UI + mạng) do T-036 đóng; ở đây kiểm phía server.
 */

async function sync(s: Setup, attemptId: string, changes: object[], operationKey = randomUUID(), cookie = s.cookie) {
  return await request(s.app).post(`/api/v1/attempts/${attemptId}/sync`)
    .set("Origin", ORIGIN).set("Cookie", cookie).send({ operationKey, changes });
}

const DEVICE_1 = randomUUID();
const DEVICE_2 = randomUUID();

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

describe("[FR-TAKE-06][NFR-REL-03] API-29 sync with per-question last-writer-wins", () => {
  it("[AC-006-11] applies a batch, returns the SyncAck after commit with a fresh anchor and persists the review flag", async () => {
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

  it("[AC-006-08] two devices: an older packet arriving later is SUPERSEDED and the newest row survives", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const first = (await start(s)).body.data;
    s.time.set(at(t0, 10));
    const second = (await start(s)).body.data; // máy thứ hai resume cùng Attempt, anchor mới (iat = 10:00 + 10')
    expect(second.attemptId).toBe(first.attemptId);
    const essay = s.questionIds.essay;

    s.time.set(at(t0, 12));
    // Máy 2 sửa lúc 10:11 (anchor 10:10 + 1').
    const newer = await sync(s, first.attemptId, [essayChange(second.anchorToken, essay, MIN, "device two at 10:11", 1, DEVICE_2)]);
    expect(newer.body.data.outcomes[0].status).toBe("APPLIED");

    s.time.set(at(t0, 13));
    // Máy 1 mất mạng, gói sửa lúc 10:08 (anchor 10:00 + 8') đến sau: không ghi đè.
    const older = await sync(s, first.attemptId, [essayChange(first.anchorToken, essay, 8 * MIN, "device one at 10:08", 99, DEVICE_1)]);
    expect(older.status).toBe(200);
    expect(older.body.data.outcomes[0]).toMatchObject({
      status: "SUPERSEDED", code: null, canonical: { value: "device two at 10:11", clientTs: at(t0, 11).toISOString(), clientSeq: 1 },
    });
    const rows = await prisma.attemptAnswer.findMany({ where: { attemptId: first.attemptId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].response).toEqual({ text: "device two at 10:11", word_count: 4 });
  });

  it("[AC-006-09] rejects invalid changes individually while valid changes in the same batch are written", async () => {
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

  it("an empty batch is valid and only returns a fresh anchor (contract SyncInput has no minItems)", async () => {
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

  it("[AC-006-12] retry with the same operationKey does not write again and returns the stored outcomes with the latest canonical", async () => {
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

  it("replay after the attempt is closed returns 409 ATTEMPT_CLOSED", async () => {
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

describe("[NFR-TIME-02][BR-TAKE-06] API-29 grace window", () => {
  it("[AC-006-10] accepts a packet received exactly at closeAt (only changes before endsAt), rejects after closeAt", async () => {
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

  it("[AC-006-10] ATTEMPT_CLOSED takes precedence over GRACE_EXPIRED for a submitted attempt", async () => {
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

describe("[FR-AUTH-03] API-29 access control", () => {
  it("requires a Student session, ownership, a trusted Origin and a valid body", async () => {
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

  it("a student removed from the class can no longer sync (404)", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    await prisma.enrollment.updateMany({ where: { studentId: s.student.id }, data: { removedAt: new Date() } });
    const res = await sync(s, session.attemptId, []);
    expect(res.status).toBe(404);
  });
});
