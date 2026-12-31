import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, expect } from "vitest";
import { createApp } from "../../../app.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";

export const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
export const EXAMS = "/api/v1/exams";
export const PASSAGE = "  Paragraph A\nline two\r\n\r\n\tParagraph B  \n";
export let app: ReturnType<typeof createApp>;
export let teacher: string;
export let otherTeacher: string;
export let student: string;
export type Method = "post" | "put" | "patch";

export function send(method: Method, path: string, body?: object, cookie = teacher) {
  const req = request(app)[method](path).set("Origin", ORIGIN).set("Cookie", cookie);
  return body === undefined ? req : req.send(body);
}

export function get(path: string, cookie = teacher) {
  return request(app).get(path).set("Cookie", cookie);
}

export async function createExam(skill: "READING" | "WRITING", cookie = teacher, title = "Đề mẫu") {
  const res = await send("post", EXAMS, undefined, cookie)
    .set("Idempotency-Key", randomUUID())
    .send({ title, skill });
  expect(res.status).toBe(201);
  return res.body.data as { examId: string } & Record<string, unknown>;
}

export const saveDraft = (examId: string, body: object, cookie = teacher) =>
  send("put", `${EXAMS}/${examId}/draft`, body, cookie);

export const publish = (examId: string, cookie = teacher) => send("post", `${EXAMS}/${examId}/publish`, undefined, cookie);

export function mcq(over: object = {}) {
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

export function tfng(over: object = {}) {
  return {
    id: randomUUID(),
    type: "TRUE_FALSE_NOT_GIVEN",
    content: "The library is old.",
    variant: "TFNG",
    correctValue: "NOT_GIVEN",
    ...over,
  };
}

export function gap(over: object = {}) {
  return {
    id: randomUUID(),
    type: "GAP_FILL",
    content: "The ___ was built in 1890",
    wordLimit: 2,
    acceptedAnswers: ["bridge", "the bridge"],
    ...over,
  };
}

export function group(questions: object[], over: object = {}) {
  return { id: randomUUID(), instructions: "Questions", questions, ...over };
}

export function passage(groups: object[], over: object = {}) {
  return { id: randomUUID(), title: "Passage", content: PASSAGE, groups, ...over };
}

export const reading = (...questions: object[]) => ({ passages: [passage([group(questions)])] });

/** [id, number] của mọi câu theo thứ tự trong cây trả về. */
export function numbering(data: { passages: Array<{ groups: Array<{ questions: Array<{ id: string; number: number }> }> }> }) {
  return data.passages.flatMap((p) => p.groups.flatMap((g) => g.questions.map((q) => [q.id, q.number])));
}

export const errorPaths = (res: request.Response) => res.body.error.details.map((d: { path: string }) => d.path);

export async function expectPublishErrors(body: object, paths: string[], skill: "READING" | "WRITING" = "READING") {
  const { examId } = await createExam(skill);
  expect((await saveDraft(examId, body)).status).toBe(200);
  const res = await publish(examId);
  expect(res.status).toBe(422);
  expect(res.body.error.code).toBe("EXAM_INVALID");
  expect(errorPaths(res)).toEqual(paths);
  expect((await get(`${EXAMS}/${examId}`)).body.data.status).toBe("DRAFT");
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupExamTest() {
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
}
