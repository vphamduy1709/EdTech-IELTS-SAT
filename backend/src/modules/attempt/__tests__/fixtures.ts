import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../../../app.js";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, loginCookie, resetDb } from "../../../test/db.js";
import type { AttemptClock } from "../attempt.clock.js";
import type { AttemptDeps } from "../attempt.ports.js";

export const ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";
export const MIN = 60_000;

/** Đồng hồ giả cho AttemptManagement: test đặt giờ "DB" tùy ý (FixedClock, specs/006 T006). */
export function fixedClock(start: Date) {
  let current = start;
  const clock: AttemptClock = { now: async () => current };
  return { clock, set: (at: Date) => { current = at; }, get: () => current };
}

/** Mốc "10:00" của kịch bản: đầu phút hiện tại, để phiên đăng nhập thật (24 giờ) vẫn hợp lệ. */
export const baseTime = () => new Date(Math.floor(Date.now() / MIN) * MIN);
export const at = (t0: Date, minutes: number, seconds = 0, ms = 0) =>
  new Date(t0.getTime() + minutes * MIN + seconds * 1000 + ms);

export const OPTION_A = randomUUID();
export const OPTION_B = randomUUID();

async function createExam(orgId: string, ownerId: string, skill: "reading" | "writing") {
  const exam = await prisma.exam.create({
    data: { orgId, ownerId, title: skill === "writing" ? "Writing Task 2" : "Reading practice", skill, status: "published" },
  });
  if (skill === "writing") {
    const section = await prisma.examSection.create({
      data: { examId: exam.id, kind: "writing_task", position: 1, body: "Discuss both views." },
    });
    const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
    const essay = await prisma.question.create({
      data: { examId: exam.id, groupId: group.id, position: 1, number: 1, type: "essay", content: { min_words: 250 } },
    });
    return { examId: exam.id, questionIds: { essay: essay.id } };
  }
  const section = await prisma.examSection.create({
    data: { examId: exam.id, kind: "reading_passage", position: 1, title: "Passage 1", body: "The bridge opened in 1890." },
  });
  const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1, instructions: "Answer." } });
  const q = (position: number, type: string, content: object, answer: object) => prisma.question.create({
    data: {
      examId: exam.id, groupId: group.id, position, number: position, type, content,
      key: { create: { answer } },
    },
  });
  const mcq = await q(1, "mcq_single", {
    stem: "When did it open?",
    options: [{ id: OPTION_A, key: "A", text: "1890" }, { id: OPTION_B, key: "B", text: "1900" }],
  }, { correct: "A" });
  const tfng = await q(2, "tfng", { statement: "It opened in 1890.", variant: "TFNG" }, { correct: "TRUE" });
  const gap = await q(3, "gap_fill", { text: "The ___ opened.", max_words: 2 }, { accepted: ["zebracrossing"] });
  return { examId: exam.id, questionIds: { mcq: mcq.id, tfng: tfng.id, gap: gap.id } };
}

/**
 * Teacher, lớp, học sinh đã ghi danh, đề đã xuất bản và bài giao. Giờ của bài giao tính theo t0.
 * App dùng đồng hồ giả và hàm chấm Reading H2 mặc định (truyền deps để thay).
 */
export async function setupAssignment(opts: {
  skill?: "reading" | "writing";
  t0: Date;
  opensAt?: Date;
  dueAt?: Date;
  durationMinutes?: number;
  deps?: Partial<AttemptDeps>;
}) {
  await resetDb();
  const teacher = await createUser({ email: "teacher@demo.com", role: "teacher" });
  const student = await createUser({ email: "student@demo.com", role: "student", fullName: "Nguyen Van A" });
  const outsider = await createUser({ email: "outsider@demo.com", role: "student" });
  const cls = await prisma.class.create({
    data: { orgId: teacher.orgId, ownerId: teacher.id, name: "IELTS 6.5", joinCode: "ABC123" },
  });
  await prisma.enrollment.create({ data: { classId: cls.id, studentId: student.id } });
  const { examId, questionIds } = await createExam(teacher.orgId, teacher.id, opts.skill ?? "writing");
  const assignment = await prisma.assignment.create({
    data: {
      orgId: teacher.orgId, classId: cls.id, examId, assignedBy: teacher.id,
      opensAt: opts.opensAt ?? at(opts.t0, -60),
      dueAt: opts.dueAt ?? at(opts.t0, 120),
      durationMinutes: opts.durationMinutes ?? 40,
    },
  });
  const time = fixedClock(opts.t0);
  const app = createApp(undefined, { clock: time.clock, ...opts.deps });
  return {
    app, time, teacher, student, outsider, classId: cls.id, examId, questionIds, assignmentId: assignment.id,
    cookie: await loginCookie(app, "student@demo.com"),
    teacherCookie: await loginCookie(app, "teacher@demo.com"),
    outsiderCookie: await loginCookie(app, "outsider@demo.com"),
  };
}

export type Setup = Awaited<ReturnType<typeof setupAssignment>>;

export async function start(s: Setup, cookie = s.cookie, key = randomUUID()) {
  return await request(s.app).post(`/api/v1/assignments/${s.assignmentId}/attempts`)
    .set("Origin", ORIGIN).set("Cookie", cookie).send({ operationKey: key });
}

export async function status(s: Setup, attemptId: string, cookie = s.cookie) {
  return await request(s.app).get(`/api/v1/attempts/${attemptId}/status`).set("Cookie", cookie);
}

export async function submit(
  s: Setup, attemptId: string, body: { changes?: object[]; submissionType?: "MANUAL" | "AUTO"; operationKey?: string } = {},
  cookie = s.cookie,
) {
  return await request(s.app).post(`/api/v1/attempts/${attemptId}/submit`)
    .set("Origin", ORIGIN).set("Cookie", cookie)
    .send({ operationKey: body.operationKey ?? randomUUID(), changes: body.changes ?? [], submissionType: body.submissionType ?? "MANUAL" });
}

export const essayChange = (anchorToken: string, questionId: string, elapsedMs: number, essay: string, clientSeq = 1, clientId = CLIENT) =>
  ({ clientId, clientSeq, anchorToken, elapsedMs, questionId, essay });

export const readingChange = (
  anchorToken: string, questionId: string, elapsedMs: number, value: string | null, clientSeq = 1,
  markedForReview = false, clientId = CLIENT,
) => ({ clientId, clientSeq, anchorToken, elapsedMs, questionId, value, markedForReview });

export const CLIENT = randomUUID();
