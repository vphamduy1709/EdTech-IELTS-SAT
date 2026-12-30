import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const EXAMS = "/api/v1/exams";
const PASSAGE = "  Paragraph A\nline two\r\n\r\n\tParagraph B  \n";

let app: ReturnType<typeof createApp>;
let teacher: string;
let otherTeacher: string;
let student: string;

beforeEach(async () => {
  await resetDb();
  await createUser({ email: "teacher@demo.com", role: "teacher" });
  await createUser({ email: "other@demo.com", role: "teacher" });
  await createUser({ email: "student@demo.com", role: "student" });
  app = createApp();
  teacher = await loginCookie(app, "teacher@demo.com");
  otherTeacher = await loginCookie(app, "other@demo.com");
  student = await loginCookie(app, "student@demo.com");
});

type Method = "post" | "put" | "patch";

function send(method: Method, path: string, body?: object, cookie = teacher) {
  const req = request(app)[method](path).set("Origin", ORIGIN).set("Cookie", cookie);
  return body === undefined ? req : req.send(body);
}

function get(path: string, cookie = teacher) {
  return request(app).get(path).set("Cookie", cookie);
}

async function createExam(skill: "READING" | "WRITING", cookie = teacher, title = "Đề mẫu") {
  const res = await send("post", EXAMS, undefined, cookie)
    .set("Idempotency-Key", randomUUID())
    .send({ title, skill });
  expect(res.status).toBe(201);
  return res.body.data as { examId: string } & Record<string, unknown>;
}

const saveDraft = (examId: string, body: object, cookie = teacher) =>
  send("put", `${EXAMS}/${examId}/draft`, body, cookie);
const publish = (examId: string, cookie = teacher) => send("post", `${EXAMS}/${examId}/publish`, undefined, cookie);

/** Giả lập đề đã giao; T-020 sẽ set cột này khi tạo assignment. */
const lockExam = (examId: string) => prisma.exam.update({ where: { id: examId }, data: { lockedAt: new Date() } });

function mcq(over: object = {}) {
  const options = [
    { id: randomUUID(), text: "Monday" },
    { id: randomUUID(), text: "Tuesday" },
  ];
  return {
    id: randomUUID(),
    type: "MULTIPLE_CHOICE",
    content: "When?",
    options,
    correctOptionId: options[1].id,
    ...over,
  };
}

function tfng(over: object = {}) {
  return {
    id: randomUUID(),
    type: "TRUE_FALSE_NOT_GIVEN",
    content: "The library is old.",
    variant: "TFNG",
    correctValue: "NOT_GIVEN",
    ...over,
  };
}

function gap(over: object = {}) {
  return {
    id: randomUUID(),
    type: "GAP_FILL",
    content: "The ___ was built in 1890",
    wordLimit: 2,
    acceptedAnswers: ["bridge", "the bridge"],
    ...over,
  };
}

function group(questions: object[], over: object = {}) {
  return { id: randomUUID(), instructions: "Questions", questions, ...over };
}

function passage(groups: object[], over: object = {}) {
  return { id: randomUUID(), title: "Passage", content: PASSAGE, groups, ...over };
}

const reading = (...questions: object[]) => ({ passages: [passage([group(questions)])] });

/** [id, number] của mọi câu theo thứ tự trong cây trả về. */
function numbering(data: { passages: Array<{ groups: Array<{ questions: Array<{ id: string; number: number }> }> }> }) {
  return data.passages.flatMap((p) => p.groups.flatMap((g) => g.questions.map((q) => [q.id, q.number])));
}

const errorPaths = (res: request.Response) => res.body.error.details.map((d: { path: string }) => d.path);

async function expectPublishErrors(body: object, paths: string[], skill: "READING" | "WRITING" = "READING") {
  const { examId } = await createExam(skill);
  expect((await saveDraft(examId, body)).status).toBe(200);
  const res = await publish(examId);
  expect(res.status).toBe(422);
  expect(res.body.error.code).toBe("EXAM_INVALID");
  expect(errorPaths(res)).toEqual(paths);
  expect((await get(`${EXAMS}/${examId}`)).body.data.status).toBe("DRAFT");
}

describe("[FR-EXM-03][TC-009] Writing Task 2 authoring", () => {
  it("[AC-003-04] defaults minWords to 250 on create and when the draft omits it", async () => {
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

  it("rejects a non-positive minWords", async () => {
    const { examId } = await createExam("WRITING");
    const res = await saveDraft(examId, { prompt: "x", minWords: 0 });
    expect(res.status).toBe(422);
    expect(errorPaths(res)).toEqual(["/minWords"]);
  });

  it("[AC-003-06] publishes only with a non-empty prompt", async () => {
    await expectPublishErrors({ prompt: " \n " }, ["/prompt"], "WRITING");
    const { examId } = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Discuss." });
    expect((await publish(examId)).body.data).toMatchObject({ status: "PUBLISHED", prompt: "Discuss." });
  });
});

describe("[FR-EXM-04][TC-010] Publish guard and content lock", () => {
  it("[AC-003-05] rejects publishing when question 9 of 13 has no accepted answer, then publishes once it is filled", async () => {
    const { examId } = await createExam("READING");
    const questions = Array.from({ length: 13 }, (_, i) => (i === 8 ? gap({ acceptedAnswers: [] }) : tfng()));
    const draft = reading(...questions);
    expect((await saveDraft(examId, draft)).status).toBe(200);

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

  it("[AC-003-07] keeps content and answers unchanged once the exam is assigned; only the title is editable", async () => {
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

  it("[AC-003-07] locks an assigned Writing exam too", async () => {
    const { examId } = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Original" });
    await lockExam(examId);
    expect((await saveDraft(examId, { prompt: "Changed" })).status).toBe(409);
    expect((await get(`${EXAMS}/${examId}`)).body.data.prompt).toBe("Original");
  });

  it("returns a published but unassigned exam to draft when its content is saved", async () => {
    const { examId } = await createExam("READING");
    const draft = reading(tfng());
    await saveDraft(examId, draft);
    await publish(examId);
    expect((await saveDraft(examId, draft)).body.data.status).toBe("DRAFT");
    expect((await prisma.exam.findUniqueOrThrow({ where: { id: examId } })).publishedAt).toBeNull();
  });

  it("[AC-003-05] reports every missing required field by type", async () => {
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

  it("reports missing passages, groups and questions", async () => {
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

  it("requires exactly one blank per gap-fill question and answers within the word limit", async () => {
    const q = "/passages/0/groups/0/questions/0";
    await expectPublishErrors(reading(gap({ content: "No blank" })), [`${q}/content`]);
    await expectPublishErrors(reading(gap({ content: "___ and ___" })), [`${q}/content`]);
    await expectPublishErrors(reading(gap({ acceptedAnswers: ["ok", " ", "one two three"] })), [
      `${q}/acceptedAnswers/1`,
      `${q}/acceptedAnswers/2`,
    ]);
  });

  it("accepts a sharedContent placeholder as the blank, only for a gap-fill question of the same group", async () => {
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
});

describe("[FR-EXM-05][TC-011] Continuous question numbering", () => {
  it("[AC-003-03] renumbers 1..N across passages after adding, deleting and reordering questions and groups", async () => {
    const { examId } = await createExam("READING");
    const [a, b, c, d, e] = [mcq(), tfng(), gap(), tfng(), mcq()];
    const g1 = group([a, b]);
    const g2 = group([c]);
    const g3 = group([d]);
    const p1 = passage([g1, g2]);
    const p2 = passage([g3]);

    const check = async (passages: object[], ids: string[]) => {
      const res = await saveDraft(examId, { passages });
      expect(res.status).toBe(200);
      const expected = ids.map((id, i) => [id, i + 1]);
      expect(numbering(res.body.data)).toEqual(expected);
      expect(numbering((await get(`${EXAMS}/${examId}`)).body.data)).toEqual(expected);
      const rows = await prisma.question.findMany({ where: { examId }, orderBy: { number: "asc" } });
      expect(rows.map((r) => [r.id, r.number])).toEqual(expected);
    };

    await check([p1, p2], [a.id, b.id, c.id, d.id]);
    // thêm câu giữa nhóm
    await check([{ ...p1, groups: [{ ...g1, questions: [a, e, b] }, g2] }, p2], [a.id, e.id, b.id, c.id, d.id]);
    // đổi thứ tự câu
    await check([{ ...p1, groups: [{ ...g1, questions: [b, a] }, g2] }, p2], [b.id, a.id, c.id, d.id]);
    // đổi thứ tự nhóm
    await check([{ ...p1, groups: [g2, g1] }, p2], [c.id, a.id, b.id, d.id]);
    // xóa câu, xóa nhóm, chuyển nhóm sang passage khác
    await check([{ ...p1, groups: [{ ...g1, questions: [b] }] }, { ...p2, groups: [g3, g2] }], [b.id, d.id, c.id]);
  });
});

describe("[FR-EXM-01][FR-EXM-02] Reading draft", () => {
  it("[AC-003-01] round-trips the three question types, keeps passage whitespace and stores answers only in question_keys", async () => {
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

  it("accepts an incomplete draft and removes an answer that was cleared", async () => {
    const { examId } = await createExam("READING");
    const question = tfng();
    await saveDraft(examId, reading(question));
    const res = await saveDraft(examId, reading({ ...question, correctValue: null, variant: null }));
    expect(res.status).toBe(200);
    expect(await prisma.questionKey.count()).toBe(0);
  });

  it("accepts the API contract example, where IDs repeat across node kinds", async () => {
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

  it("rejects malformed bodies with VALIDATION_ERROR", async () => {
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

  it("rejects inconsistent trees with INVALID_DRAFT and keeps the saved draft", async () => {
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

  it("rejects Matching Headings while the type is disabled", async () => {
    const { examId } = await createExam("READING");
    const heading = { id: randomUUID(), type: "MATCHING_HEADINGS" };
    const headingOptions = [{ id: randomUUID(), text: "i" }];
    const res = await saveDraft(examId, { passages: [passage([group([heading], { headingOptions })])] });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("QUESTION_TYPE_DISABLED");
  });

  it("serializes concurrent saves into one complete tree", async () => {
    const { examId } = await createExam("READING");
    const [a, b] = [tfng(), gap()];
    const results = await Promise.all([saveDraft(examId, reading(a, b)), saveDraft(examId, reading(b, a))]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const rows = await prisma.question.findMany({ where: { examId }, orderBy: { number: "asc" } });
    expect(rows.map((r) => r.number)).toEqual([1, 2]);
    expect(await prisma.examSection.count({ where: { examId } })).toBe(1);
  });
});

describe("[FR-AUTH-03] Exam access control, list and idempotency", () => {
  it("rejects guests, students, other teachers and untrusted origins on every endpoint", async () => {
    const { examId } = await createExam("READING");
    const calls: Array<["get" | Method, string, object | undefined]> = [
      ["post", EXAMS, { title: "x", skill: "READING" }],
      ["get", EXAMS, undefined],
      ["get", `${EXAMS}/${examId}`, undefined],
      ["put", `${EXAMS}/${examId}/draft`, { passages: [] }],
      ["post", `${EXAMS}/${examId}/publish`, undefined],
      ["patch", `${EXAMS}/${examId}/title`, { title: "x" }],
    ];
    for (const [method, path, body] of calls) {
      const call = (cookie: string) => request(app)[method](path).set("Origin", ORIGIN).set("Cookie", cookie).send(body);
      expect((await call("")).status).toBe(401);
      expect((await call(student)).status).toBe(403);
      if (path !== EXAMS) expect((await call(otherTeacher)).status).toBe(404);
      if (method !== "get") {
        const noOrigin = await request(app)[method](path).set("Cookie", teacher).send(body);
        expect(noOrigin.body.error.code).toBe("CSRF_REJECTED");
      }
    }
    expect((await get(`${EXAMS}/not-a-uuid`)).status).toBe(404);
  });

  it("hides soft-deleted exams", async () => {
    const { examId } = await createExam("READING");
    await prisma.exam.update({ where: { id: examId }, data: { deletedAt: new Date() } });
    expect((await get(`${EXAMS}/${examId}`)).status).toBe(404);
    expect((await publish(examId)).status).toBe(404);
    expect((await get(EXAMS)).body.data).toEqual([]);
  });

  it("lists only own exams as summaries without content or answers, filtered by status and paginated", async () => {
    const draft = await createExam("READING", teacher, "Nháp");
    const published = await createExam("READING", teacher, "Xuất bản");
    await createExam("WRITING", otherTeacher);
    await saveDraft(published.examId, reading(tfng()));
    await publish(published.examId);

    const all = await get(EXAMS);
    expect(all.body.pagination).toEqual({ page: 1, pageSize: 50, total: 2 });
    expect(all.body.data.map((e: { examId: string }) => e.examId)).toEqual([published.examId, draft.examId]);

    const filtered = await get(`${EXAMS}?status=PUBLISHED`);
    expect(filtered.body.data).toEqual([
      { examId: published.examId, title: "Xuất bản", skill: "READING", status: "PUBLISHED", contentLocked: false },
    ]);
    const page2 = await get(`${EXAMS}?page=2&pageSize=1`);
    expect(page2.body.data.map((e: { examId: string }) => e.examId)).toEqual([draft.examId]);
    expect((await get(`${EXAMS}?status=draft`)).status).toBe(422);
    expect((await get(`${EXAMS}?pageSize=101`)).status).toBe(422);
  });

  it("requires Idempotency-Key on API-18, replays the same payload and rejects a different one", async () => {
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
});
