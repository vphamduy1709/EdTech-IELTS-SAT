import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";

const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
const EXAMS = "/api/v1/exams";

let app: ReturnType<typeof createApp>;
let cookie: string;

beforeEach(async () => {
  await resetDb();
  await createUser({ email: "teacher@demo.com", role: "teacher" });
  app = createApp();
  cookie = await loginCookie(app, "teacher@demo.com");
});

async function createExam(skill: "READING" | "WRITING"): Promise<string> {
  const res = await request(app)
    .post(EXAMS)
    .set("Origin", ORIGIN)
    .set("Cookie", cookie)
    .set("Idempotency-Key", randomUUID())
    .send({ title: "Đề", skill });
  expect(res.status).toBe(201);
  return res.body.data.examId;
}

// async để request được gửi ngay (supertest chỉ gửi khi được await).
async function saveDraft(examId: string, body: object) {
  return await request(app).put(`${EXAMS}/${examId}/draft`).set("Origin", ORIGIN).set("Cookie", cookie).send(body);
}

async function publish(examId: string) {
  return await request(app).post(`${EXAMS}/${examId}/publish`).set("Origin", ORIGIN).set("Cookie", cookie);
}

async function getExam(examId: string) {
  return (await request(app).get(`${EXAMS}/${examId}`).set("Cookie", cookie)).body.data;
}

const tfng = (correctValue: string | null = "TRUE") => ({
  id: randomUUID(),
  type: "TRUE_FALSE_NOT_GIVEN",
  content: "Statement",
  variant: "TFNG",
  correctValue,
});

const reading = (...questions: object[]) => ({
  passages: [
    {
      id: randomUUID(),
      title: "Passage",
      content: "Text",
      groups: [{ id: randomUUID(), instructions: "Questions", questions }],
    },
  ],
});

/** Chờ tới khi có truy vấn đang bị khóa chặn, để thứ tự song song trong test là xác định. */
async function waitForBlockedQuery() {
  for (let i = 0; i < 150; i += 1) {
    const [{ count }] = await prisma.$queryRaw<Array<{ count: number }>>`
      SELECT count(*)::int AS count FROM pg_stat_activity
      WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    if (count > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error("No query was blocked");
}

describe("[FR-EXM-04] Concurrent exam changes", () => {
  it("rejects a save that was waiting while the exam got assigned", async () => {
    const examId = await createExam("WRITING");
    await saveDraft(examId, { prompt: "Original" });
    const { save } = await prisma.$transaction(
      async (tx) => {
        await tx.exam.update({ where: { id: examId }, data: { lockedAt: new Date() } });
        const save = saveDraft(examId, { prompt: "Changed" });
        await waitForBlockedQuery();
        return { save };
      },
      { timeout: 10_000 },
    );
    expect((await save).status).toBe(409);
    expect((await getExam(examId)).prompt).toBe("Original");
  });

  it("never leaves an invalid draft published when save and publish race", async () => {
    const examId = await createExam("READING");
    await saveDraft(examId, reading(tfng()));
    const [saved, published] = await Promise.all([saveDraft(examId, reading(tfng(null))), publish(examId)]);
    expect(saved.status).toBe(200);
    expect([200, 422]).toContain(published.status);
    expect((await getExam(examId)).status).toBe("DRAFT");
  });

  it("returns INVALID_DRAFT when another exam commits the same new ID first", async () => {
    const mine = await createExam("READING");
    const other = await createExam("READING");
    const draft = reading(tfng());
    const { save } = await prisma.$transaction(
      async (tx) => {
        await tx.examSection.create({
          data: { id: draft.passages[0].id, examId: other, kind: "reading_passage", position: 1 },
        });
        const save = saveDraft(mine, draft);
        await waitForBlockedQuery();
        return { save };
      },
      { timeout: 10_000 },
    );
    const res = await save;
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("INVALID_DRAFT");
    expect((await getExam(mine)).passages).toEqual([]);
  });
});

describe("[FR-EXM-01] Content table constraints (ERD v1 §6)", () => {
  it("rejects values outside the CHECK constraints", async () => {
    const examId = await createExam("WRITING");
    const where = { examId };
    const cases: Array<[() => Promise<unknown>, RegExp]> = [
      [() => prisma.exam.update({ where: { id: examId }, data: { skill: "sat" } }), /exams_skill_check/],
      [() => prisma.exam.update({ where: { id: examId }, data: { status: "x" } }), /exams_status_check/],
      [() => prisma.examSection.updateMany({ where, data: { kind: "x" } }), /exam_sections_kind_check/],
      [() => prisma.question.updateMany({ where, data: { type: "x" } }), /questions_type_check/],
      [() => prisma.question.updateMany({ where, data: { content: [] } }), /questions_content_object_check/],
    ];
    for (const [run, message] of cases) await expect(run()).rejects.toThrow(message);
  });

  it("allows swapping positions in a deferred transaction but rejects duplicates", async () => {
    const examId = await createExam("READING");
    const [a, b] = [tfng(), tfng()];
    await saveDraft(examId, reading(a, b));
    const move = (id: string, position: number) => prisma.question.update({ where: { id }, data: { position } });
    await expect(move(a.id, 2)).rejects.toMatchObject({ code: "P2002" });
    await prisma.$transaction([prisma.$executeRaw`SET CONSTRAINTS ALL DEFERRED`, move(a.id, 2), move(b.id, 1)]);
    const rows = await prisma.question.findMany({ where: { examId }, orderBy: { position: "asc" } });
    expect(rows.map((r) => r.id)).toEqual([b.id, a.id]);
  });
});
