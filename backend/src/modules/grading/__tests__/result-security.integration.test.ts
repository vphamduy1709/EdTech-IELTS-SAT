import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import {
  at, baseTime, OPTION_A, OPTION_B, readingChange, setupAssignment, start, status, submit, type Setup,
} from "../../attempt/__tests__/fixtures.js";

const resultPath = (id: string) => `/api/v1/attempts/${id}/result`;
const reviewPath = (id: string) => `/api/v1/attempts/${id}/reading-review`;
const get = (s: Setup, path: string, cookie = s.cookie) => request(s.app).get(path).set("Cookie", cookie);

async function submittedReading(answers: { mcq: string; tfng: string; gap?: string } = { mcq: OPTION_A, tfng: "FALSE" }) {
  const t0 = baseTime();
  const s = await setupAssignment({ skill: "reading", t0 });
  const scale = await prisma.bandScale.create({
    data: { orgId: s.student.orgId, code: randomUUID(), skill: "reading", totalQuestions: 3,
      mapping: Array.from({ length: 4 }, (_, score) => ({ min: score, max: score, band: score * 0.5 })) },
  });
  await prisma.exam.update({ where: { id: s.examId }, data: { bandScaleId: scale.id, lockedAt: t0 } });
  const opened = await start(s);
  expect(opened.status).toBe(201);
  expect(containsSensitiveFields(opened.body)).toBe(false);
  const { attemptId, anchorToken } = opened.body.data as { attemptId: string; anchorToken: string };
  s.time.set(at(t0, 5));
  const submitted = await submit(s, attemptId, { changes: [
    readingChange(anchorToken, s.questionIds.mcq, 60_000, answers.mcq, 1),
    readingChange(anchorToken, s.questionIds.tfng, 60_000, answers.tfng, 2),
    ...(answers.gap === undefined ? [] : [readingChange(anchorToken, s.questionIds.gap, 60_000, answers.gap, 3)]),
  ] });
  expect(submitted.status).toBe(200);
  expect(containsSensitiveFields(submitted.body)).toBe(false);
  return { s, t0, attemptId };
}

function containsSensitiveFields(value: unknown): boolean {
  return /"(?:correctAnswers?|correctAnswerLabels?|studentAnswerLabel|correct|isCorrect|answerKeys?|questionKey|key|accepted|correctOptionId|correctValue|explanation|solution)"\s*:/i.test(JSON.stringify(value).replace(/[_-]/g, ""));
}

describe("[FR-GRD-06][NFR-SEC-02][TC-026] Student result and immediate Reading review (CR-11)", () => {
  it("[AC-008-04] blocks result and review while Reading attempt is in_progress and leaks no keys in safe exam/status responses", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const opened = await start(s);
    expect(opened.status).toBe(201);
    expect(containsSensitiveFields(opened.body)).toBe(false);
    const { attemptId } = opened.body.data as { attemptId: string };

    const safeStatus = await status(s, attemptId);
    expect(safeStatus.status).toBe(200);
    expect(containsSensitiveFields(safeStatus.body)).toBe(false);

    const earlyResult = await get(s, resultPath(attemptId));
    expect(earlyResult.status).toBe(409);
    expect(earlyResult.body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    expect(containsSensitiveFields(earlyResult.body)).toBe(false);

    const earlyReview = await get(s, reviewPath(attemptId));
    expect(earlyReview.status).toBe(409);
    expect(earlyReview.body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    expect(containsSensitiveFields(earlyReview.body)).toBe(false);
  });

  it("[AC-008-05] returns Reading aggregate and per-question review immediately after submit before deadline", async () => {
    const { s, t0, attemptId } = await submittedReading();
    const expectedReadingResult = {
      attemptId,
      skill: "READING",
      status: "GRADED",
      rawCorrect: 1,
      totalQuestions: 3,
      band: 0.5,
      examTitle: "Reading practice",
      className: "IELTS 6.5",
      targetBand: null,
      submittedAt: at(t0, 5).toISOString(),
      elapsedMinutes: 5,
    };
    // Still well before assignment deadline (t0 + 120m) — CR-11 releases Reading review immediately after submit/grade.
    s.time.set(at(t0, 5, 1));
    const result = await get(s, resultPath(attemptId));
    expect(result.status).toBe(200);
    expect(result.headers["cache-control"]).toBe("no-store");
    expect(result.body.data).toEqual(expectedReadingResult);
    expect(containsSensitiveFields(result.body)).toBe(false);

    const review = await get(s, reviewPath(attemptId));
    expect(review.status).toBe(200);
    expect(review.headers["cache-control"]).toBe("no-store");
    expect(review.body.data).toEqual({ attemptId, questions: [
      { questionId: s.questionIds.mcq, number: 1, studentAnswer: OPTION_A, correctAnswers: [OPTION_A],
        studentAnswerLabel: "A. 1890", correctAnswerLabels: ["A. 1890"], correct: true },
      { questionId: s.questionIds.tfng, number: 2, studentAnswer: "FALSE", correctAnswers: ["TRUE"],
        studentAnswerLabel: "FALSE", correctAnswerLabels: ["TRUE"], correct: false },
      { questionId: s.questionIds.gap, number: 3, studentAnswer: null, correctAnswers: ["zebracrossing"],
        studentAnswerLabel: null, correctAnswerLabels: ["zebracrossing"], correct: false },
    ] });
    expect(containsSensitiveFields((await status(s, attemptId)).body)).toBe(false);
  });

  it("[AC-008-05] labels a wrong choice, NOT GIVEN and a cleared answer without internal ids", async () => {
    const { s, attemptId } = await submittedReading({ mcq: OPTION_B, tfng: "NOT_GIVEN", gap: " " });
    const { questions } = (await get(s, reviewPath(attemptId)).expect(200)).body.data;
    expect(questions.map((q: { studentAnswerLabel: string | null; correctAnswerLabels: string[] }) =>
      [q.studentAnswerLabel, q.correctAnswerLabels])).toEqual([
      ["B. 1900", ["A. 1890"]], ["NOT GIVEN", ["TRUE"]], [null, ["zebracrossing"]],
    ]);
  });

  it("[AC-008-04] rejects missing session, Teacher, foreign Student, and removed enrollment before disclosing results", async () => {
    const { s, t0, attemptId } = await submittedReading();
    for (const path of [resultPath(attemptId), reviewPath(attemptId)]) {
      expect((await request(s.app).get(path)).status).toBe(401);
      expect((await get(s, path, s.teacherCookie)).status).toBe(403);
      expect((await get(s, path, s.outsiderCookie)).status).toBe(404);
      expect((await get(s, path, s.outsiderCookie)).body).not.toHaveProperty("data");
    }
    await prisma.enrollment.update({ where: { classId_studentId: { classId: s.classId, studentId: s.student.id } }, data: { removedAt: at(t0, 6) } });
    for (const path of [resultPath(attemptId), reviewPath(attemptId)]) {
      expect((await get(s, path)).status).toBe(404);
    }
  });

  it("[AC-008-04] rejects an active Writing attempt and a Writing review without querying keys", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const opened = await start(s);
    const attemptId = opened.body.data.attemptId as string;
    expect((await get(s, resultPath(attemptId))).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    expect((await get(s, reviewPath(attemptId))).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    s.time.set(at(t0, 5));
    expect((await submit(s, attemptId)).status).toBe(200);
    expect((await get(s, reviewPath(attemptId))).body.error.code).toBe("WRONG_EXAM_SKILL");
  });

  it("[AC-008-06] shows Writing pending without draft values and published rubric only after publication", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const opened = await start(s);
    const attemptId = opened.body.data.attemptId as string;
    s.time.set(at(t0, 5));
    expect((await submit(s, attemptId)).status).toBe(200);
    const grade = await prisma.grade.create({
      data: { attemptId, questionId: s.questionIds.essay, graderId: s.teacher.id, status: "draft",
        items: { create: [{ criterion: "TR", band: 7, comment: "Draft secret" }] } },
    });
    const pending = await get(s, resultPath(attemptId));
    expect(pending.body.data).toEqual({ attemptId, skill: "WRITING", status: "SUBMITTED" });
    expect(JSON.stringify(pending.body)).not.toContain("Draft secret");
    await prisma.grade.update({ where: { id: grade.id }, data: {
      status: "published", overallBand: 6.5, publishedAt: at(t0, 6),
      items: { create: [
        { criterion: "CC", band: 6.5, comment: "CC note" },
        { criterion: "LR", band: 6.5, comment: "LR note" },
        { criterion: "GRA", band: 6, comment: "GRA note" },
      ] },
    } });
    await prisma.gradeItem.update({ where: { gradeId_criterion: { gradeId: grade.id, criterion: "TR" } }, data: { comment: "TR note" } });
    await prisma.attempt.update({ where: { id: attemptId }, data: { resultStatus: "graded", band: 6.5 } });
    const published = await get(s, resultPath(attemptId));
    expect(published.status).toBe(200);
    expect(published.body.data).toEqual({
      attemptId,
      skill: "WRITING",
      status: "GRADED",
      band: 6.5,
      examTitle: "Writing Task 2",
      className: "IELTS 6.5",
      targetBand: null,
      submittedAt: at(t0, 5).toISOString(),
      elapsedMinutes: 5,
      publishedCriteria: [
        { criterion: "TR", score: 7, comment: "TR note" },
        { criterion: "CC", score: 6.5, comment: "CC note" },
        { criterion: "LR", score: 6.5, comment: "LR note" },
        { criterion: "GRA", score: 6, comment: "GRA note" },
      ],
    });
  });
});
