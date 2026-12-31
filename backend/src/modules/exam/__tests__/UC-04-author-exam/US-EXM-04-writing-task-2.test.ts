import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { createExam, saveDraft, publish, errorPaths, expectPublishErrors, setupExamTest } from "../helpers.js";

setupExamTest();

describe("[UC-04][US-EXM-04][FR-EXM-03] tạo đề Writing Task 2", () => {
  it("[TC-009][AC1-US-EXM-04] defaults minWords to 250 on create and when the draft omits it", async () => {
    const exam = await createExam("WRITING");
    expect(exam).toEqual({
      examId: exam.examId,
      title: "Đề mẫu",
      skill: "WRITING",
      status: "DRAFT",
      contentLocked: false,
      prompt: "",
      minWords: 250,
    });

    const essay = await prisma.question.findFirstOrThrow({ where: { examId: exam.examId } });
    const custom = await saveDraft(exam.examId, { prompt: "Discuss.", minWords: 300 });
    expect(custom.body.data).toMatchObject({ prompt: "Discuss.", minWords: 300 });

    const omitted = await saveDraft(exam.examId, { prompt: "Discuss both views." });
    expect(omitted.status).toBe(200);
    expect(omitted.body.data).toMatchObject({ prompt: "Discuss both views.", minWords: 250 });

    const after = await prisma.question.findMany({ where: { examId: exam.examId }, include: { key: true } });
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ id: essay.id, type: "essay", content: { min_words: 250 }, key: null });
  });

  it("[TC-009] rejects a non-positive minWords", async () => {
    const { examId } = await createExam("WRITING");
    const res = await saveDraft(examId, { prompt: "x", minWords: 0 });
    expect(res.status).toBe(422);
    expect(errorPaths(res)).toEqual(["/minWords"]);
  });

  it("[TC-009][AC2-US-EXM-04] publishes only with a non-empty prompt", async () => {
    await expectPublishErrors({ prompt: " \n " }, ["/prompt"], "WRITING");
    const { examId } = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Discuss." });
    expect((await publish(examId)).body.data).toMatchObject({ status: "PUBLISHED", prompt: "Discuss." });
  });
});
