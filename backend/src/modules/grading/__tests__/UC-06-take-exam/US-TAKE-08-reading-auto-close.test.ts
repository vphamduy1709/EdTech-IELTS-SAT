import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at } from "../../../attempt/__tests__/fixtures.js";
import { withDefaults } from "../../../attempt/attempt.ports.js";
import { closeExpiredAttempts } from "../../../attempt/autoclose.job.js";
import { readingGrader } from "../../reading-grade.service.js";
import { setupReading } from "../reading-helpers.js";

describe("[UC-06][US-TAKE-08][FR-TAKE-09] tự đóng bài Reading và chấm bằng cùng bộ chấm", () => {
  it("[TC-025][AC1-US-TAKE-08][AC4-US-TAKE-07] auto-closes through the same adapter, counts missing answers, and does not invent answer rows", async () => {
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
