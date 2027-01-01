import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  EXAMS,
  PASSAGE,
  otherTeacher,
  send,
  get,
  createExam,
  saveDraft,
  mcq,
  tfng,
  gap,
  group,
  passage,
  reading,
  numbering,
  errorPaths,
  setupExamTest,
} from "../helpers.js";

setupExamTest();

describe("[UC-04][US-EXM-01][FR-EXM-01] tạo đề Reading", () => {
  it("[TC-114][AC1-US-EXM-01] round-trips the three question types, keeps passage whitespace and stores answers only in question_keys", async () => {
    const { examId } = await createExam("READING");
    const questions = [mcq(), tfng({ variant: "YNNG", correctValue: "YES" }), gap()];
    const draft = reading(...questions);
    const res = await saveDraft(examId, draft);
    expect(res.status).toBe(200);
    const numbered = questions.map((q, i) => ({ ...q, number: i + 1 }));
    expect(res.body.data.passages[0].content).toBe(PASSAGE);
    expect(res.body.data.passages[0].groups[0].questions).toEqual(numbered);

    const rows = await prisma.question.findMany({
      where: { examId },
      orderBy: { number: "asc" },
      include: { key: true },
    });
    expect(rows.map((r) => r.type)).toEqual(["mcq_single", "tfng", "gap_fill"]);
    expect(rows.map((r) => r.key?.answer)).toEqual([
      { correct: "B" },
      { correct: "YES" },
      { accepted: ["bridge", "the bridge"] },
    ]);
    expect(JSON.stringify(rows.map((r) => r.content))).not.toMatch(/correct|accepted/);
  });

  it("[TECH] accepts the API contract example, where IDs repeat across node kinds", async () => {
    const { examId } = await createExam("READING");
    const id = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;
    const options = [
      { id: id(1), text: "Monday" },
      { id: id(4), text: "Tuesday" },
    ];
    const question = { id: id(3), type: "MULTIPLE_CHOICE", content: "When?", options, correctOptionId: id(1) };
    const groups = [{ id: id(2), instructions: "Choose.", questions: [question] }];
    const res = await saveDraft(examId, { passages: [{ id: id(1), title: "Sample", content: "Text", groups }] });
    expect(res.status).toBe(200);
  });

  it("[TECH] rejects malformed bodies with VALIDATION_ERROR", async () => {
    const { examId } = await createExam("READING");
    const four = { passages: [1, 2, 3, 4].map(() => passage([])) };
    const oneOption = mcq({ options: [{ id: randomUUID(), text: "A" }], correctOptionId: null });
    const cases: Array<[object, string]> = [
      [four, "/passages"],
      [{ passages: [], extra: 1 }, "/extra"],
      [reading(oneOption), "/passages/0/groups/0/questions/0/options"],
      [reading(gap({ type: "SPEAKING" })), "/passages/0/groups/0/questions/0/type"],
      [{ passages: [passage([], { content: "a\u0000b" })] }, "/passages/0/content"],
    ];
    for (const [body, path] of cases) {
      const res = await saveDraft(examId, body);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(errorPaths(res)).toContain(path);
    }
  });

  it("[TECH] rejects inconsistent trees with INVALID_DRAFT and keeps the saved draft", async () => {
    const { examId } = await createExam("READING");
    const saved = tfng();
    await saveDraft(examId, reading(saved));
    const other = await createExam("READING", otherTeacher);
    const foreign = tfng();
    const foreignDraft = reading(foreign);
    await saveDraft(other.examId, foreignDraft, otherTeacher);

    const dup = tfng();
    const q = "/passages/0/groups/0/questions";
    const cases: Array<[object, string]> = [
      [reading(dup, dup), `${q}/1/id`],
      [reading(mcq({ correctOptionId: randomUUID() })), `${q}/0/correctOptionId`],
      [reading(tfng({ variant: "YNNG", correctValue: "TRUE" })), `${q}/0/correctValue`],
      [reading(foreign), `${q}/0/id`],
      [{ passages: [{ ...foreignDraft.passages[0], groups: [] }] }, "/passages/0/id"],
      [{ prompt: "Writing body" }, "/prompt"],
    ];
    for (const [body, path] of cases) {
      const res = await saveDraft(examId, body);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("INVALID_DRAFT");
      expect(errorPaths(res)).toEqual([path]);
    }
    expect(numbering((await get(`${EXAMS}/${examId}`)).body.data)).toEqual([[saved.id, 1]]);
    expect(await prisma.question.count({ where: { examId: other.examId } })).toBe(1);
  });

  it("[TECH] rejects Matching Headings while the type is disabled", async () => {
    const { examId } = await createExam("READING");
    const heading = { id: randomUUID(), type: "MATCHING_HEADINGS" };
    const headingOptions = [{ id: randomUUID(), text: "i" }];
    const res = await saveDraft(examId, { passages: [passage([group([heading], { headingOptions })])] });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("QUESTION_TYPE_DISABLED");
  });

  it("[TECH] serializes concurrent saves into one complete tree", async () => {
    const { examId } = await createExam("READING");
    const [a, b] = [tfng(), gap()];
    const results = await Promise.all([saveDraft(examId, reading(a, b)), saveDraft(examId, reading(b, a))]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const rows = await prisma.question.findMany({ where: { examId }, orderBy: { number: "asc" } });
    expect(rows.map((r) => r.number)).toEqual([1, 2]);
    expect(await prisma.examSection.count({ where: { examId } })).toBe(1);
  });

  it("[TECH] requires Idempotency-Key on API-18, replays the same payload and rejects a different one", async () => {
    const body = { title: "Đề", skill: "READING" };
    expect((await send("post", EXAMS, body)).status).toBe(422);
    const key = randomUUID();
    const first = await send("post", EXAMS).set("Idempotency-Key", key).send(body);
    const again = await send("post", EXAMS).set("Idempotency-Key", key).send(body);
    expect(again.status).toBe(201);
    expect(again.body).toEqual(first.body);
    expect(first.body.data.passages).toEqual([]);
    const conflict = await send("post", EXAMS).set("Idempotency-Key", key).send({ ...body, title: "Khác" });
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
    expect(await prisma.exam.count()).toBe(1);
  });

  it("[TC-115][AC2-US-EXM-01] rejects a fourth passage and keeps the saved draft", async () => {
    const { examId } = await createExam("READING");
    const passages = [passage([group([tfng()])]), passage([]), passage([])];
    expect((await saveDraft(examId, { passages })).status).toBe(200);
    const before = (await get(`${EXAMS}/${examId}`)).body.data;
    expect(before.passages).toHaveLength(3);
    expect((await saveDraft(examId, { passages: [...passages, passage([])] })).status).toBe(422);
    expect((await get(`${EXAMS}/${examId}`)).body.data).toEqual(before);
  });
});
