import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  EXAMS,
  send,
  get,
  createExam,
  saveDraft,
  publish,
  mcq,
  tfng,
  gap,
  group,
  passage,
  reading,
  expectPublishErrors,
  setupExamTest,
} from "../helpers.js";

/** Giả lập đề đã giao; T-020 sẽ set cột này khi tạo assignment. */
const lockExam = (examId: string) => prisma.exam.update({ where: { id: examId }, data: { lockedAt: new Date() } });

setupExamTest();

describe("[UC-04][US-EXM-05][FR-EXM-04] lưu nháp, xuất bản và khóa đề đã giao", () => {
  it("[TC-010][AC1-US-EXM-05] rejects publishing when question 9 of 13 has no accepted answer", async () => {
    const { examId } = await createExam("READING");
    const questions = Array.from({ length: 13 }, (_, i) => (i === 8 ? gap({ acceptedAnswers: [] }) : tfng()));
    expect((await saveDraft(examId, reading(...questions))).status).toBe(200);

    const rejected = await publish(examId);
    expect(rejected.status).toBe(422);
    expect(rejected.body.error.code).toBe("EXAM_INVALID");
    expect(rejected.body.error.details).toEqual([
      {
        path: "/passages/0/groups/0/questions/8/acceptedAnswers",
        code: "REQUIRED",
        message: "Câu 9: thiếu đáp án được chấp nhận.",
      },
    ]);
    expect((await get(`${EXAMS}/${examId}`)).body.data.status).toBe("DRAFT");
  });

  it("[TC-130][AC4-US-EXM-05] publishes a Reading draft once the missing answer is filled and keeps the first publish time", async () => {
    const { examId } = await createExam("READING");
    const questions = Array.from({ length: 13 }, (_, i) => (i === 8 ? gap({ acceptedAnswers: [] }) : tfng()));
    await saveDraft(examId, reading(...questions));
    await publish(examId);

    questions[8] = { ...questions[8], acceptedAnswers: ["bridge"] };
    await saveDraft(examId, reading(...questions));
    const ok = await publish(examId);
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe("PUBLISHED");
    expect(ok.body.data).toEqual((await get(`${EXAMS}/${examId}`)).body.data);

    const first = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(first.publishedAt).not.toBeNull();
    expect((await publish(examId)).status).toBe(200);
    const second = await prisma.exam.findUniqueOrThrow({ where: { id: examId } });
    expect(second.publishedAt).toEqual(first.publishedAt);
  });

  it("[TC-131][AC4-US-EXM-05] publishes a Writing exam with a non-empty prompt", async () => {
    const { examId } = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Discuss." });
    expect((await publish(examId)).body.data).toMatchObject({ status: "PUBLISHED", prompt: "Discuss." });
  });

  it("[TC-128][AC3-US-EXM-05] keeps content and answers unchanged once the exam is assigned; only the title is editable", async () => {
    const { examId } = await createExam("READING");
    const question = tfng();
    const draft = reading(question);
    await saveDraft(examId, draft);
    await publish(examId);
    await lockExam(examId);

    const res = await saveDraft(examId, reading({ ...question, correctValue: "TRUE" }));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EXAM_LOCKED");
    const key = await prisma.questionKey.findUniqueOrThrow({ where: { questionId: question.id } });
    expect(key.answer).toEqual({ correct: "NOT_GIVEN" });

    const renamed = await send("patch", `${EXAMS}/${examId}/title`, { title: "  Tên mới " });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data).toMatchObject({ title: "Tên mới", status: "PUBLISHED", contentLocked: true });
    expect(renamed.body.data).toEqual((await get(`${EXAMS}/${examId}`)).body.data);
    expect((await publish(examId)).status).toBe(200);
  });

  it("[TC-129][AC3-US-EXM-05] locks an assigned Writing exam too", async () => {
    const { examId } = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Original" });
    await lockExam(examId);
    expect((await saveDraft(examId, { prompt: "Changed" })).status).toBe(409);
    expect((await get(`${EXAMS}/${examId}`)).body.data.prompt).toBe("Original");
  });

  it("[TC-132][AC5-US-EXM-05] returns a published but unassigned exam to draft when its content is saved", async () => {
    const { examId } = await createExam("READING");
    const draft = reading(tfng());
    await saveDraft(examId, draft);
    await publish(examId);
    expect((await saveDraft(examId, draft)).body.data.status).toBe("DRAFT");
    expect((await prisma.exam.findUniqueOrThrow({ where: { id: examId } })).publishedAt).toBeNull();
  });

  it("[TC-124][AC1-US-EXM-05] reports every missing required field by type", async () => {
    const q = "/passages/0/groups/0/questions";
    const bare = (type: string) => ({ id: randomUUID(), type });
    await expectPublishErrors(reading(bare("MULTIPLE_CHOICE"), bare("TRUE_FALSE_NOT_GIVEN"), bare("GAP_FILL")), [
      `${q}/0/content`,
      `${q}/0/options`,
      `${q}/0/correctOptionId`,
      `${q}/1/content`,
      `${q}/1/variant`,
      `${q}/1/correctValue`,
      `${q}/2/content`,
      `${q}/2/wordLimit`,
      `${q}/2/acceptedAnswers`,
    ]);
    const optionId = randomUUID();
    const options = [
      { id: optionId, text: "A" },
      { id: randomUUID(), text: " " },
    ];
    await expectPublishErrors(reading(mcq({ options, correctOptionId: optionId })), [`${q}/0/options/1/text`]);
  });

  it("[TC-125][AC1-US-EXM-05] reports missing passages, groups and questions", async () => {
    await expectPublishErrors({ passages: [] }, ["/passages"]);
    await expectPublishErrors({ passages: [{ id: randomUUID(), groups: [] }] }, [
      "/passages/0/title",
      "/passages/0/content",
      "/passages/0/groups",
    ]);
    await expectPublishErrors({ passages: [passage([{ id: randomUUID(), questions: [] }])] }, [
      "/passages/0/groups/0/instructions",
      "/passages/0/groups/0/questions",
    ]);
  });

  it("[TC-124][AC1-US-EXM-05] requires exactly one blank and non-empty answers per gap-fill question", async () => {
    const q = "/passages/0/groups/0/questions/0";
    await expectPublishErrors(reading(gap({ content: "No blank" })), [`${q}/content`]);
    await expectPublishErrors(reading(gap({ content: "___ and ___" })), [`${q}/content`]);
    await expectPublishErrors(reading(gap({ acceptedAnswers: ["ok", " "] })), [`${q}/acceptedAnswers/1`]);
  });

  it("[TC-126][AC1-US-EXM-05] rejects gap-fill answers over the word limit", async () => {
    const q = "/passages/0/groups/0/questions/0";
    await expectPublishErrors(reading(gap({ acceptedAnswers: ["ok", " ", "one two three"] })), [
      `${q}/acceptedAnswers/1`,
      `${q}/acceptedAnswers/2`,
    ]);
  });

  it("[TC-124][AC1-US-EXM-05] accepts a sharedContent placeholder as the blank, only for a gap-fill question of the same group", async () => {
    const question = gap({ content: "" });
    const withShared = (sharedContent: string) => ({ passages: [passage([group([question], { sharedContent })])] });
    const { examId } = await createExam("READING");
    const saved = await saveDraft(examId, withShared(`Built by {{q:${question.id}}}.`));
    expect(saved.body.data.passages[0].groups[0].sharedContent).toBe(`Built by {{q:${question.id}}}.`);
    expect((await publish(examId)).status).toBe(200);

    question.id = randomUUID();
    await expectPublishErrors(withShared(`{{q:${question.id}}} {{q:${randomUUID()}}}`), [
      "/passages/0/groups/0/sharedContent",
    ]);
  });

  it("[TC-127][AC2-US-EXM-05] accepts an incomplete draft and removes an answer that was cleared", async () => {
    const { examId } = await createExam("READING");
    const question = tfng();
    await saveDraft(examId, reading(question));
    const res = await saveDraft(examId, reading({ ...question, correctValue: null, variant: null }));
    expect(res.status).toBe(200);
    expect(await prisma.questionKey.count()).toBe(0);
  });
});
