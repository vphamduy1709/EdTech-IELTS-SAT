import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, OPTION_A, readingChange, submit } from "../../../attempt/__tests__/fixtures.js";
import { setupReading } from "../reading-helpers.js";

describe("[UC-06][US-TAKE-07][FR-TAKE-08] nộp bài Reading còn câu trống", () => {
  it("[TC-191][AC4-US-TAKE-07] accepts the submission, scores blank answers as wrong and does not invent answer rows", async () => {
    const { s, t0, session } = await setupReading();
    s.time.set(at(t0, 5));
    const result = await submit(s, session.attemptId, {
      changes: [readingChange(session.anchorToken, s.questionIds.mcq, 60_000, OPTION_A, 1)],
    });
    expect(result.status).toBe(200);
    expect(result.body.data.result).toMatchObject({ status: "GRADED", rawCorrect: 1, totalQuestions: 3, band: 0.5 });
    const answers = await prisma.attemptAnswer.findMany({ where: { attemptId: session.attemptId } });
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ questionId: s.questionIds.mcq, isCorrect: true, score: 1 });
  });
});
