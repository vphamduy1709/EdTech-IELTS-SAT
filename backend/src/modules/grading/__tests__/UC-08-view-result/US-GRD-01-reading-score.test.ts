import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, OPTION_A, readingChange, status, submit } from "../../../attempt/__tests__/fixtures.js";
import { seedScale, setupReading } from "../reading-helpers.js";

describe("[UC-08][US-GRD-01][FR-GRD-01] chấm Reading ngay khi nộp", () => {
  it("[TC-025][AC1-US-GRD-01][AC2-US-GRD-01][AC2-US-TAKE-07] grades a manual submission, exposes only the aggregate and replays without scoring twice", async () => {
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

  it("[TC-025] rolls back submission, final changes and result when the pinned scale is invalid even if a fallback exists", async () => {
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
});
