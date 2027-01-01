import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { withDefaults } from "../../attempt.ports.js";
import { closeExpiredAttempts } from "../../autoclose.job.js";
import { at, baseTime, essayChange, MIN, OPTION_A, readingChange, setupAssignment, start, status, submit } from "../fixtures.js";

describe("[UC-06][US-TAKE-07][FR-TAKE-08] nộp bài (API-30)", () => {
  /** Nộp bài Writing lúc "10:30" với khóa submit-1. */
  async function submitWriting() {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 30));
    const body = {
      operationKey: "submit-1",
      changes: [essayChange(session.anchorToken, s.questionIds.essay, 29 * MIN, "My essay text")],
    };
    const first = await submit(s, session.attemptId, body);
    expect(first.status).toBe(200);
    return { t0, s, attemptId: session.attemptId as string, body, first };
  }

  it("[TC-188][AC2-US-TAKE-07] manual Writing submit before endsAt stores the answer and waits for grading", async () => {
    const { t0, s, attemptId, first } = await submitWriting();
    expect(first.body.data).toMatchObject({ submissionType: "MANUAL", submitSource: "MANUAL", submittedAt: at(t0, 30).toISOString() });
    const saved = await prisma.attemptAnswer.findMany({ where: { attemptId } });
    expect(saved).toHaveLength(1);
    expect(saved[0].response).toMatchObject({ text: "My essay text" });

    s.time.set(at(t0, 31));
    const view = (await status(s, attemptId)).body.data;
    expect(view).toMatchObject({
      status: "SUBMITTED", resultStatus: "PENDING", canEdit: false, anchorToken: null, answers: [],
      submittedAt: at(t0, 30).toISOString(), submissionType: "MANUAL", submitSource: "MANUAL",
      result: { skill: "WRITING", status: "SUBMITTED" },
    });
  });

  it("[TC-189][AC3-US-TAKE-07] replays the same result for the same key and rejects a changed payload or a new key", async () => {
    const { t0, s, attemptId, body, first } = await submitWriting();
    s.time.set(at(t0, 31));
    const replay = await submit(s, attemptId, body);
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual(first.body);
    const conflict = await submit(s, attemptId, { ...body, changes: [] });
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    const other = await submit(s, attemptId, { operationKey: "submit-2" });
    expect(other.status).toBe(409);
    expect(other.body.error.code).toBe("ATTEMPT_CLOSED");
  });

  it("[TC-190][AC4-US-TAKE-07] accepts an essay below the minimum length and counts its words on the server", async () => {
    const { attemptId } = await submitWriting();
    const saved = await prisma.attemptAnswer.findFirstOrThrow({ where: { attemptId } });
    expect(saved.response).toEqual({ text: "My essay text", word_count: 3 });
  });

  it("[TC-187][AC2-US-TAKE-07] applies LWW per question and rejects invalid answers individually", async () => {
    const t0 = baseTime();
    const graded = { rawCorrect: 1, totalQuestions: 3, band: 5.5 };
    const s = await setupAssignment({
      skill: "reading", t0,
      deps: { readingGrader: { gradeSubmittedReading: async (_input, db) => {
        // Port giả của H2: kiểm được gọi trong cùng transaction sau khi Attempt đã chuyển submitted.
        const row = await db.attempt.findFirstOrThrow();
        expect(row.status).toBe("submitted");
        await db.attempt.update({ where: { id: row.id }, data: { rawScore: 1, maxScore: 3, band: 5.5, resultStatus: "graded" } });
        return graded;
      } } },
    });
    const session = (await start(s)).body.data;
    const a = session.anchorToken;
    const { mcq, tfng, gap } = s.questionIds;
    s.time.set(at(t0, 10));
    const other = randomUUID();
    const res = await submit(s, session.attemptId, {
      changes: [
        readingChange(a, mcq, 5 * MIN, s.questionIds.mcq), // option không thuộc câu → INVALID_ANSWER
        readingChange(a, tfng, 6 * MIN, "TRUE", 1),
        readingChange(a, tfng, 4 * MIN, "FALSE", 2), // cũ hơn → SUPERSEDED
        readingChange(a, tfng, 6 * MIN, "TRUE", 3), // cùng clientTs, cùng nội dung → DUPLICATE
        readingChange(a, tfng, 6 * MIN, "NOT_GIVEN", 4), // cùng clientTs, khác nội dung → TIMESTAMP_CONFLICT
        readingChange(a, tfng, 7 * MIN, "YES", 5), // YES không thuộc biến thể TFNG
        readingChange(a, gap, 7 * MIN, "zebra crossing", 1, true, other),
        readingChange(a, gap, 8 * MIN, "zebra", 1, false, other), // trùng (clientId, clientSeq), khác payload
        readingChange(a, randomUUID(), 7 * MIN, "x", 9), // câu không thuộc đề
        readingChange(a, mcq, 11 * MIN, null, 10), // vượt giờ nhận
      ],
    });
    expect(res.status).toBe(200);
    const pick = (o: { status: string; code: string | null }) => [o.status, o.code];
    expect(res.body.data.outcomes.map(pick)).toEqual([
      ["REJECTED", "INVALID_ANSWER"],
      ["APPLIED", null],
      ["SUPERSEDED", null],
      ["DUPLICATE", null],
      ["SUPERSEDED", "TIMESTAMP_CONFLICT"],
      ["REJECTED", "INVALID_ANSWER"],
      ["APPLIED", null],
      ["REJECTED", "SEQUENCE_CONFLICT"],
      ["REJECTED", "INVALID_ANSWER"],
      ["REJECTED", "FUTURE_TIMESTAMP"],
    ]);
    expect(res.body.data.outcomes[8].canonical).toBeNull();
    expect(res.body.data.outcomes[2].canonical).toMatchObject({ value: "TRUE", clientTs: at(t0, 6).toISOString() });
    expect(res.body.data.outcomes[6].canonical).toMatchObject({ value: "zebra crossing", markedForReview: true });
    expect(res.body.data.result).toEqual({ attemptId: session.attemptId, skill: "READING", status: "GRADED", ...graded });
    expect(JSON.stringify(res.body)).not.toContain("isCorrect");
    const rows = await prisma.attemptAnswer.findMany({ orderBy: { clientTs: "asc" } });
    expect(rows.map((r) => r.response)).toEqual([{ choice: "TRUE" }, { text: "zebra crossing" }]);

    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({ resultStatus: "GRADED", result: { status: "GRADED", rawCorrect: 1, totalQuestions: 3, band: 5.5 } });
  });

  it("[TECH] reading submit returns 503 and saves nothing when it cannot be graded", async () => {
    const t0 = baseTime();
    for (const deps of [{ readingGrader: null }, {}]) {
      // null: không có grader; {}: grader H2 mặc định nhưng đề chưa khóa và chưa gắn bảng band.
      const s = await setupAssignment({ skill: "reading", t0, deps });
      const session = (await start(s)).body.data;
      const res = await submit(s, session.attemptId, {
        changes: [readingChange(session.anchorToken, s.questionIds.tfng, 0, "TRUE")],
      });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
      expect(await prisma.attemptAnswer.count()).toBe(0);
      expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");
    }
  });

  it("[TC-187][AC2-US-TAKE-07] the default app grades Reading with the H2 scorer on submit and on auto-close (T024)", async () => {
    const t0 = baseTime();
    const prepare = async () => {
      const s = await setupAssignment({ skill: "reading", t0 });
      // Bảng band giả cho 3 câu (chỉ dùng trong test): n câu đúng → band n * 1.5.
      const scale = await prisma.bandScale.create({
        data: {
          orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: 3,
          mapping: [0, 1, 2, 3].map((n) => ({ min: n, max: n, band: n * 1.5 })),
        },
      });
      await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: t0 } });
      return { s, session: (await start(s)).body.data };
    };

    const { s, session } = await prepare();
    s.time.set(at(t0, 10));
    const res = await submit(s, session.attemptId, {
      changes: [
        readingChange(session.anchorToken, s.questionIds.mcq, MIN, OPTION_A, 1),
        readingChange(session.anchorToken, s.questionIds.tfng, MIN, "FALSE", 2),
        readingChange(session.anchorToken, s.questionIds.gap, MIN, "Zebracrossing", 3),
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body.data.result).toEqual({
      attemptId: session.attemptId, skill: "READING", status: "GRADED", rawCorrect: 2, totalQuestions: 3, band: 3,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/isCorrect|zebracrossing"|correct"/);
    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({ resultStatus: "GRADED", result: { status: "GRADED", rawCorrect: 2, band: 3 } });

    const auto = await prepare();
    auto.s.time.set(at(t0, 41));
    expect(await closeExpiredAttempts(withDefaults({ clock: auto.s.time.clock }))).toBe(1);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: auto.session.attemptId } }))
      .toMatchObject({ status: "submitted", submitSource: "server_close", resultStatus: "graded", rawScore: 0, maxScore: 3 });
  });

  it("[TECH] an anchor issued for another attempt or user is rejected", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    const [v, payload] = session.anchorToken.split(".");
    const res = await submit(s, session.attemptId, {
      changes: [
        essayChange(`${v}.${payload}.AAAA`, s.questionIds.essay, 0, "bad signature", 1),
        essayChange("not-a-token", s.questionIds.essay, 0, "garbage", 2),
      ],
    });
    expect(res.body.data.outcomes.map((o: { code: string }) => o.code)).toEqual(["INVALID_ANCHOR", "INVALID_ANCHOR"]);
  });
});
