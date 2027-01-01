import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import {
  ORIGIN,
  EXAMS,
  app,
  teacher,
  otherTeacher,
  student,
  type Method,
  get,
  createExam,
  saveDraft,
  publish,
  tfng,
  reading,
  setupExamTest,
} from "../helpers.js";

setupExamTest();

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền truy cập đề", () => {
  /** Mọi endpoint của đề: [method, path, body]. */
  const endpoints = (examId: string): Array<["get" | Method, string, object | undefined]> => [
    ["post", EXAMS, { title: "x", skill: "READING" }],
    ["get", EXAMS, undefined],
    ["get", `${EXAMS}/${examId}`, undefined],
    ["put", `${EXAMS}/${examId}/draft`, { passages: [] }],
    ["post", `${EXAMS}/${examId}/publish`, undefined],
    ["patch", `${EXAMS}/${examId}/title`, { title: "x" }],
  ];

  it("[TC-079][AC1-US-AUTH-03] rejects guests, students and untrusted origins on every endpoint", async () => {
    const { examId } = await createExam("READING");
    for (const [method, path, body] of endpoints(examId)) {
      const call = (cookie: string) => request(app)[method](path).set("Origin", ORIGIN).set("Cookie", cookie).send(body);
      expect((await call("")).status).toBe(401);
      expect((await call(student)).status).toBe(403);
      if (method !== "get") {
        const noOrigin = await request(app)[method](path).set("Cookie", teacher).send(body);
        expect(noOrigin.body.error.code).toBe("CSRF_REJECTED");
      }
    }
  });

  it("[TC-082][AC2-US-AUTH-03] rejects other teachers on every endpoint of an exam", async () => {
    const { examId } = await createExam("READING");
    for (const [method, path, body] of endpoints(examId)) {
      if (path === EXAMS) continue;
      const res = await request(app)[method](path).set("Origin", ORIGIN).set("Cookie", otherTeacher).send(body);
      expect(res.status).toBe(404);
    }
    expect((await get(`${EXAMS}/not-a-uuid`)).status).toBe(404);
  });

  it("[TECH] hides soft-deleted exams", async () => {
    const { examId } = await createExam("READING");
    await prisma.exam.update({ where: { id: examId }, data: { deletedAt: new Date() } });
    expect((await get(`${EXAMS}/${examId}`)).status).toBe(404);
    expect((await publish(examId)).status).toBe(404);
    expect((await get(EXAMS)).body.data).toEqual([]);
  });

  it("[TC-082][AC2-US-AUTH-03] lists only own exams as summaries without content or answers, filtered by status and paginated", async () => {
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
});
