import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import type { AuthUser } from "../../auth/auth.types.js";
import type { QuestionSpec } from "../../exam/exam.student-view.js";
import { signAnchor } from "../anchor.js";
import type { AnswerRow } from "../attempt.mapper.js";
import { applyChanges } from "../attempt.sync.js";

/**
 * Unit test LWW của applyChanges (specs/006 T017, API contract v1.1.1 §7.2), không cần DB:
 * transaction giả chỉ giữ bảng attempt_answers trong bộ nhớ.
 */

const T0 = Date.UTC(2026, 11, 8, 10, 0, 0);
const MIN = 60_000;
const user: AuthUser = {
  id: randomUUID(), orgId: randomUUID(), role: "student", sessionId: randomUUID(), sessionExpiresAt: new Date(T0 + 24 * 60 * MIN),
};
const attempt = { id: randomUUID(), endsAt: new Date(T0 + 40 * MIN) };
const OPT_A = randomUUID();
const OPT_B = randomUUID();
const Q = { mcq: randomUUID(), tfng: randomUUID(), gap: randomUUID(), essay: randomUUID() };
const questions = new Map<string, QuestionSpec>([
  [Q.mcq, { kind: "mcq", options: [{ id: OPT_A, key: "A" }, { id: OPT_B, key: "B" }] }],
  [Q.tfng, { kind: "tfng", variant: "TFNG" }],
  [Q.gap, { kind: "gap_fill", wordLimit: 2 }],
]);
const essayQuestions = new Map<string, QuestionSpec>([[Q.essay, { kind: "essay", minWords: 250 }]]);
const CLIENT_1 = randomUUID();
const CLIENT_2 = randomUUID();

const anchor = (iat = T0, claims: Partial<{ o: string; u: string; a: string; end: number }> = {}) =>
  signAnchor({ o: user.orgId, u: user.id, a: attempt.id, iat, end: attempt.endsAt.getTime(), ...claims });

function reading(questionId: string, elapsedMs: number, value: string | null, extra: Partial<{
  clientId: string; clientSeq: number; markedForReview: boolean; anchorToken: string;
}> = {}) {
  return {
    clientId: extra.clientId ?? CLIENT_1, clientSeq: extra.clientSeq ?? 1, anchorToken: extra.anchorToken ?? anchor(),
    elapsedMs, questionId, value, markedForReview: extra.markedForReview ?? false,
  };
}

/** attempt_answers giả: đủ cho findMany / upsert / attempt.update mà applyChanges dùng. */
function fakeTx(initial: AnswerRow[] = []) {
  const rows = new Map(initial.map((row) => [row.questionId, { ...row }]));
  const writes: string[] = [];
  let lastSyncedAt: Date | null = null;
  const tx = {
    attemptAnswer: {
      findMany: async () => [...rows.values()].map((row) => ({ ...row })),
      upsert: async ({ create, update }: { create: AnswerRow & { attemptId: string }; update: Omit<AnswerRow, "questionId"> }) => {
        writes.push(create.questionId);
        const current = rows.get(create.questionId);
        rows.set(create.questionId, current ? { ...current, ...update } : { ...create });
      },
    },
    attempt: { update: async ({ data }: { data: { lastSyncedAt: Date } }) => { lastSyncedAt = data.lastSyncedAt; } },
  };
  return {
    tx: tx as unknown as Prisma.TransactionClient,
    rows, writes, lastSyncedAt: () => lastSyncedAt,
  };
}

const row = (questionId: string, response: Prisma.JsonValue, clientTsMs: number, flagged = false): AnswerRow => ({
  questionId, response, flagged, clientTs: new Date(clientTsMs), clientSeq: 1, serverUpdatedAt: new Date(clientTsMs + 1000),
});

const run = (changes: Parameters<typeof applyChanges>[1], fake = fakeTx(), now = T0 + 30 * MIN, specs = questions) =>
  applyChanges({ user, attempt, now: new Date(now), questions: specs }, changes, fake.tx);

describe("[FR-TAKE-06][NFR-REL-03] applyChanges LWW per question", () => {
  it("[TC-015][AC2-US-TAKE-01] APPLIED: first write and newer clientTs overwrite; clientTs = anchor iat + elapsedMs, never device time", async () => {
    const fake = fakeTx();
    const out = await run([
      reading(Q.mcq, 5 * MIN, OPT_A, { clientSeq: 1 }),
      reading(Q.mcq, 6 * MIN, OPT_B, { clientSeq: 2 }),
    ], fake);
    expect(out.map((o) => [o.status, o.code])).toEqual([["APPLIED", null], ["APPLIED", null]]);
    // canonical là dòng cuối của câu trong batch, không phải dòng tạm.
    expect(out[0].canonical).toMatchObject({ value: OPT_B, clientTs: new Date(T0 + 6 * MIN).toISOString(), clientSeq: 2 });
    expect(fake.rows.get(Q.mcq)?.response).toEqual({ choice: "B" });
    expect(fake.lastSyncedAt()).toEqual(new Date(T0 + 30 * MIN));
  });

  it("[TC-182][AC3-US-TAKE-06] SUPERSEDED: an older change arriving later keeps the committed row", async () => {
    const fake = fakeTx([row(Q.tfng, { choice: "TRUE" }, T0 + 10 * MIN)]);
    const [out] = await run([reading(Q.tfng, 9 * MIN, "FALSE")], fake);
    expect(out).toMatchObject({ status: "SUPERSEDED", code: null, canonical: { value: "TRUE" } });
    expect(fake.writes).toEqual([]);
    expect(fake.lastSyncedAt()).toBeNull();
  });

  it("[TC-182][AC3-US-TAKE-06] DUPLICATE for equal clientTs and payload; SUPERSEDED + TIMESTAMP_CONFLICT for equal clientTs, different payload", async () => {
    const fake = fakeTx([row(Q.tfng, { choice: "TRUE" }, T0 + 10 * MIN)]);
    const out = await run([
      reading(Q.tfng, 10 * MIN, "TRUE", { clientSeq: 1 }),
      reading(Q.tfng, 10 * MIN, "FALSE", { clientSeq: 2 }),
      reading(Q.tfng, 10 * MIN, "TRUE", { clientSeq: 3, markedForReview: true }),
    ], fake);
    expect(out.map((o) => [o.status, o.code])).toEqual([
      ["DUPLICATE", null], ["SUPERSEDED", "TIMESTAMP_CONFLICT"], ["SUPERSEDED", "TIMESTAMP_CONFLICT"],
    ]);
    expect(fake.rows.get(Q.tfng)?.response).toEqual({ choice: "TRUE" });
  });

  it("[TC-182][AC3-US-TAKE-06] does not compare clientSeq across clients: a newer clientTs from another device wins", async () => {
    const fake = fakeTx();
    const out = await run([
      reading(Q.gap, 8 * MIN, "bridge", { clientId: CLIENT_1, clientSeq: 50 }),
      reading(Q.gap, 9 * MIN, "tower", { clientId: CLIENT_2, clientSeq: 1 }),
      reading(Q.gap, 7 * MIN, "river", { clientId: CLIENT_1, clientSeq: 51 }),
    ], fake);
    expect(out.map((o) => o.status)).toEqual(["APPLIED", "APPLIED", "SUPERSEDED"]);
    expect(fake.rows.get(Q.gap)).toMatchObject({ response: { text: "tower" }, clientSeq: 1 });
  });

  it("value = null clears the answer and the review flag is stored (FR-TAKE-10)", async () => {
    const fake = fakeTx([row(Q.mcq, { choice: "A" }, T0 + 5 * MIN)]);
    const out = await run([
      reading(Q.mcq, 6 * MIN, null, { markedForReview: true }),
      reading(Q.tfng, 6 * MIN, null, { markedForReview: true, clientSeq: 2 }),
    ], fake);
    expect(out.map((o) => o.status)).toEqual(["APPLIED", "APPLIED"]);
    expect(fake.rows.get(Q.mcq)).toMatchObject({ response: { choice: null }, flagged: true });
    expect(out[0].canonical).toMatchObject({ value: null, markedForReview: true });
  });
});

describe("[NFR-TIME-02][BR-TAKE-06] applyChanges cutoff and rejections", () => {
  it("[TC-171][AC3-US-TAKE-05] rejects clientTs = endsAt (strict cutoff) and accepts 1 ms before", async () => {
    const out = await run([
      reading(Q.mcq, 40 * MIN, OPT_A, { clientSeq: 1 }),
      reading(Q.tfng, 40 * MIN - 1, "TRUE", { clientSeq: 2 }),
    ], fakeTx(), T0 + 40 * MIN + 20_000);
    expect(out.map((o) => [o.status, o.code])).toEqual([["REJECTED", "CHANGE_AFTER_CUTOFF"], ["APPLIED", null]]);
    expect(out[0].canonical).toBeNull();
  });

  it("[TC-015][AC2-US-TAKE-01] FUTURE_TIMESTAMP when clientTs is after the DB admission time", async () => {
    const [out] = await run([reading(Q.mcq, 31 * MIN, OPT_A)], fakeTx(), T0 + 30 * MIN);
    expect(out).toMatchObject({ status: "REJECTED", code: "FUTURE_TIMESTAMP" });
  });

  it("[TC-173][AC3-US-TAKE-05] INVALID_ANCHOR for a tampered token or one issued for another attempt, user, org or endsAt", async () => {
    const [v, payload, sig] = anchor().split(".");
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    const forged = `${v}.${Buffer.from(JSON.stringify({ ...claims, iat: T0 - 30 * MIN })).toString("base64url")}.${sig}`;
    const tokens = [
      forged,
      anchor(T0, { a: randomUUID() }),
      anchor(T0, { u: randomUUID() }),
      anchor(T0, { o: randomUUID() }),
      anchor(T0, { end: attempt.endsAt.getTime() + MIN }),
      anchor(T0 + 31 * MIN), // phát "trong tương lai" so với giờ nhận
      "not-a-token",
    ];
    const out = await run(tokens.map((anchorToken, i) => reading(Q.mcq, MIN, OPT_A, { anchorToken, clientSeq: i + 1 })));
    expect(out.every((o) => o.status === "REJECTED" && o.code === "INVALID_ANCHOR")).toBe(true);
  });

  it("[TC-172][AC3-US-TAKE-05] INVALID_ANSWER for an unknown question, unknown option, wrong TFNG value or wrong change shape", async () => {
    const fake = fakeTx();
    const out = await run([
      reading(randomUUID(), MIN, OPT_A, { clientSeq: 1 }),
      reading(Q.mcq, MIN, randomUUID(), { clientSeq: 2 }),
      reading(Q.tfng, MIN, "YES", { clientSeq: 3 }),
      { clientId: CLIENT_1, clientSeq: 4, anchorToken: anchor(), elapsedMs: MIN, questionId: Q.mcq, essay: "text" },
    ], fake);
    expect(out.map((o) => [o.status, o.code])).toEqual(Array(4).fill(["REJECTED", "INVALID_ANSWER"]));
    expect(out[0].canonical).toBeNull();
    expect(fake.writes).toEqual([]);
  });

  it("[TC-172][AC3-US-TAKE-05] INVALID_ANSWER for a Reading change on the essay question", async () => {
    const [out] = await run([reading(Q.essay, MIN, "text")], fakeTx(), T0 + 30 * MIN, essayQuestions);
    expect(out).toMatchObject({ status: "REJECTED", code: "INVALID_ANSWER" });
  });

  it("SEQUENCE_CONFLICT when one batch reuses (clientId, clientSeq) for a different payload; valid changes still apply", async () => {
    const fake = fakeTx();
    const out = await run([
      reading(Q.mcq, MIN, OPT_A, { clientSeq: 7 }),
      reading(Q.mcq, MIN, OPT_A, { clientSeq: 7 }), // cùng payload → không phải xung đột
      reading(Q.tfng, MIN, "TRUE", { clientSeq: 7 }),
      reading(Q.gap, MIN, "bridge", { clientSeq: 8 }),
    ], fake);
    expect(out.map((o) => [o.status, o.code])).toEqual([
      ["APPLIED", null], ["DUPLICATE", null], ["REJECTED", "SEQUENCE_CONFLICT"], ["APPLIED", null],
    ]);
    expect([...fake.rows.keys()].sort()).toEqual([Q.mcq, Q.gap].sort());
  });

  it("[TC-174][AC4-US-TAKE-05] returns one outcome per input in input order", async () => {
    const changes = [
      reading(Q.gap, 3 * MIN, "a", { clientSeq: 3 }),
      reading(Q.mcq, MIN, OPT_A, { clientSeq: 1 }),
      reading(Q.tfng, 2 * MIN, "NOT_GIVEN", { clientSeq: 2 }),
    ];
    const out = await run(changes);
    expect(out.map((o) => [o.questionId, o.clientSeq])).toEqual(changes.map((c) => [c.questionId, c.clientSeq]));
  });

  it("[TC-190][AC4-US-TAKE-07] essay is normalised CRLF → LF with a server word count", async () => {
    const fake = fakeTx();
    const [out] = await run([{
      clientId: CLIENT_1, clientSeq: 1, anchorToken: anchor(), elapsedMs: MIN, questionId: Q.essay, essay: "One two\r\nthree",
    }], fake, T0 + 30 * MIN, essayQuestions);
    expect(out).toMatchObject({ status: "APPLIED", canonical: { value: "One two\nthree", markedForReview: false } });
    expect(fake.rows.get(Q.essay)?.response).toEqual({ text: "One two\nthree", word_count: 3 });
  });
});
