import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import {
  at, baseTime, OPTION_A, readingChange, setupAssignment, start, status, submit, type Setup,
} from "../../attempt/__tests__/fixtures.js";
import { withDefaults } from "../../attempt/attempt.ports.js";
import { closeExpiredAttempts } from "../../attempt/autoclose.job.js";
import { readingGrader } from "../reading-grade.service.js";

async function seedScale(s: Setup, length = 3) {
  // Synthetic test fixture only, not a production band table.
  return prisma.bandScale.create({
    data: {
      orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: length,
      mapping: Array.from({ length: length + 1 }, (_, n) => ({ min: n, max: n, band: n * 0.5 })),
    },
  });
}

async function setupReading(pinnedQuestionCount = 3) {
  const t0 = baseTime();
  const s = await setupAssignment({ skill: "reading", t0, deps: { readingGrader } });
  const scale = await seedScale(s, pinnedQuestionCount);
  await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: t0 } });
  const response = await start(s);
  expect(response.status).toBe(201);
  return { s, t0, session: response.body.data as { attemptId: string; anchorToken: string } };
}

describe("[FR-GRD-01][TC-025] Reading handoff to T-027", () => {
  it("[AC-006-13][AC-008-01][AC-008-03] grades a manual submission, exposes only the aggregate and replays without scoring twice", async () => {
    const { s, t0, session } = await setupReading();
    s.time.set(at(t0, 5));
    const operationKey = randomUUID();
    const changes = [
      readingChange(session.anchorToken, s.questionIds.mcq, 60_000, OPTION_A, 1),
      readingChange(session.anchorToken, s.questionIds.tfng, 60_000, "FALSE", 2),
      readingChange(session.anchorToken, s.questionIds.gap, 60_000, "  ZEBRACROSSING  ", 3),
    ];
    const result = await submit(s, session.attemptId, { operationKey, changes });
    expect(result.status).toBe(200);
    expect(result.body.data.result).toEqual({
      attemptId: session.attemptId, skill: "READING", status: "GRADED", rawCorrect: 2, totalQuestions: 3, band: 1,
    });
    const duplicate = await submit(s, session.attemptId, { operationKey, changes });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body).toEqual(result.body);
    const attempt = await prisma.attempt.findUniqueOrThrow({
      where: { id: session.attemptId }, include: { answers: true },
    });
    expect(attempt).toMatchObject({ status: "submitted", resultStatus: "graded", rawScore: 2, maxScore: 3 });
    expect(attempt.answers).toEqual(expect.arrayContaining([
      expect.objectContaining({ questionId: s.questionIds.mcq, isCorrect: true, score: 1, response: { choice: "A" } }),
      expect.objectContaining({ questionId: s.questionIds.tfng, isCorrect: false, score: 0, response: { choice: "FALSE" } }),
      expect.objectContaining({ questionId: s.questionIds.gap, isCorrect: true, score: 1 }),
    ]));
    const view = (await status(s, session.attemptId)).body.data;
    expect(view.result).toEqual(result.body.data.result);
    expect(view.answers).toEqual([]);
  });

  it("rolls back submission, final changes and result when the pinned scale is invalid even if a fallback exists", async () => {
    const { s, t0, session } = await setupReading(2);
    await seedScale(s);
    s.time.set(at(t0, 5));
    const response = await submit(s, session.attemptId, {
      changes: [readingChange(session.anchorToken, s.questionIds.mcq, 60_000, OPTION_A)],
    });
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(JSON.stringify(response.body)).not.toContain("READING_CONFIG_UNAVAILABLE");
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).toMatchObject({
      status: "in_progress", submittedAt: null, resultStatus: "pending", rawScore: null, maxScore: null, band: null,
    });
    expect(await prisma.attemptAnswer.count({ where: { attemptId: session.attemptId } })).toBe(0);
  });

  it("[AC-006-16][AC-006-17] auto-closes through the same adapter, counts missing answers, and does not invent answer rows", async () => {
    const { s, t0, session } = await setupReading();
    await prisma.attemptAnswer.create({
      data: { attemptId: session.attemptId, questionId: s.questionIds.mcq, response: { choice: "A" },
        clientTs: at(t0, 1), clientSeq: 1, serverUpdatedAt: at(t0, 1) },
    });
    s.time.set(at(t0, 41));
    const deps = withDefaults({ clock: s.time.clock, readingGrader });
    expect(await closeExpiredAttempts(deps)).toBe(1);
    expect(await closeExpiredAttempts(deps)).toBe(0);
    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId }, include: { answers: true } });
    expect(attempt).toMatchObject({ status: "submitted", submitSource: "server_close", resultStatus: "graded", rawScore: 1, maxScore: 3 });
    expect(Number(attempt.band)).toBe(0.5);
    expect(attempt.answers).toHaveLength(1);
    expect(attempt.answers[0]).toMatchObject({ isCorrect: true, score: 1 });
  });
});
