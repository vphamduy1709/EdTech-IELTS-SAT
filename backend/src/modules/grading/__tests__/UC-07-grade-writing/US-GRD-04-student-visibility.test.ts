import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, setupAssignment, start, submit } from "../../../attempt/__tests__/fixtures.js";
import { resultPath, get } from "../result-helpers.js";

describe("[UC-07][US-GRD-04][FR-GRD-05][NFR-SEC-02] học sinh chỉ thấy điểm Writing sau khi công bố", () => {
  /** Bài Writing đã nộp, giáo viên mới lưu nháp một tiêu chí. */
  async function draftGraded() {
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
    return { t0, s, attemptId, grade };
  }

  it("[TC-029][AC1-US-GRD-04] shows Writing pending without draft values", async () => {
    const { s, attemptId } = await draftGraded();
    const pending = await get(s, resultPath(attemptId));
    expect(pending.body.data).toEqual({ attemptId, skill: "WRITING", status: "SUBMITTED" });
    expect(JSON.stringify(pending.body)).not.toContain("Draft secret");
  });

  it("[TC-211][AC1-US-GRD-04] shows the published rubric after publication", async () => {
    const { t0, s, attemptId, grade } = await draftGraded();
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
