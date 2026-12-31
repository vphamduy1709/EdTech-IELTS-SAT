import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { baseTime, setupAssignment, start, type Setup } from "../../attempt/__tests__/fixtures.js";
import { readingGrader } from "../reading-grade.service.js";

export async function seedScale(s: Setup, length = 3) {
  // Synthetic test fixture only, not a production band table.
  return prisma.bandScale.create({
    data: {
      orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: length,
      mapping: Array.from({ length: length + 1 }, (_, n) => ({ min: n, max: n, band: n * 0.5 })),
    },
  });
}

export async function setupReading(pinnedQuestionCount = 3) {
  const t0 = baseTime();
  const s = await setupAssignment({ skill: "reading", t0, deps: { readingGrader } });
  const scale = await seedScale(s, pinnedQuestionCount);
  await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: t0 } });
  const response = await start(s);
  expect(response.status).toBe(201);
  return { s, t0, session: response.body.data as { attemptId: string; anchorToken: string } };
}
