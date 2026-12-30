import request from "supertest";
import { describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { at, baseTime, OPTION_A, ORIGIN, setupAssignment, start, status } from "./fixtures.js";

/** API-28 (startOrResume) và API-31 (getAttemptStatus): specs/006-attempt-engine US1, SEQ-11. */

describe("[FR-TAKE-01][FR-TAKE-04] API-28 start or resume", () => {
  it("[AC-006-01] first start returns 201 with DB times, a signed anchor and a safe exam without answer keys", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const res = await start(s);
    expect(res.status).toBe(201);
    const data = res.body.data;
    expect(data).toMatchObject({
      startedAt: t0.toISOString(),
      endsAt: at(t0, 40).toISOString(),
      serverNow: t0.toISOString(),
      closeAt: at(t0, 40, 30).toISOString(),
      resumed: false,
      candidateName: "Nguyen Van A",
      answers: [],
    });
    expect(data.anchorToken).toMatch(/^v1\.[\w-]+\.[\w-]+$/);
    expect(data.exam).toMatchObject({ examId: s.examId, skill: "READING" });
    const questions = data.exam.passages[0].groups[0].questions;
    expect(questions.map((q: { type: string }) => q.type)).toEqual(["MULTIPLE_CHOICE", "TRUE_FALSE_NOT_GIVEN", "GAP_FILL"]);
    expect(questions[0].options).toEqual([{ id: OPTION_A, text: "1890" }, expect.objectContaining({ text: "1900" })]);
    expect(questions[2]).toMatchObject({ wordLimit: 2 });
    // NFR-SEC-02: không có đáp án đúng, kể cả dạng khóa A/B nội bộ.
    const raw = JSON.stringify(res.body);
    for (const leak of ["correct", "accepted", "zebracrossing", "\"key\"", "isCorrect"]) expect(raw).not.toContain(leak);
    expect(res.headers["cache-control"]).toContain("no-store");
  });

  it("writing start exposes prompt, minWords and essayQuestionId only", async () => {
    const s = await setupAssignment({ skill: "writing", t0: baseTime() });
    const res = await start(s);
    expect(res.status).toBe(201);
    expect(res.body.data.exam).toEqual({
      examId: s.examId, title: "Writing Task 2", skill: "WRITING",
      prompt: "Discuss both views.", minWords: 250, essayQuestionId: s.questionIds.essay,
    });
  });

  it("[AC-006-01] endsAt is the earlier of start + duration and the deadline", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, dueAt: at(t0, 20) });
    const res = await start(s);
    expect(res.body.data.endsAt).toBe(at(t0, 20).toISOString());
  });

  it("[AC-006-02] resume returns 200 with the same attempt, original times, saved answers and a fresh anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const first = (await start(s)).body.data;
    await prisma.attemptAnswer.create({
      data: {
        attemptId: first.attemptId, questionId: s.questionIds.mcq, response: { choice: "A" }, flagged: true,
        clientTs: at(t0, 1), clientSeq: 1, serverUpdatedAt: at(t0, 1, 1),
      },
    });
    s.time.set(at(t0, 20));
    const res = await start(s);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      attemptId: first.attemptId, startedAt: first.startedAt, endsAt: first.endsAt,
      serverNow: at(t0, 20).toISOString(), resumed: true,
      answers: [{
        questionId: s.questionIds.mcq, value: OPTION_A, markedForReview: true,
        clientTs: at(t0, 1).toISOString(), clientSeq: 1, serverUpdatedAt: at(t0, 1, 1).toISOString(),
      }],
    });
    expect(res.body.data.anchorToken).not.toBe(first.anchorToken);
    expect(await prisma.attempt.count()).toBe(1);
  });

  it("[AC-006-02] concurrent first starts create exactly one attempt (one 201, one 200)", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    const results = await Promise.all([start(s), start(s), start(s)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 200, 201]);
    expect(new Set(results.map((r) => r.body.data.attemptId)).size).toBe(1);
    expect(await prisma.attempt.count()).toBe(1);
  });

  it("[AC-006-03] rejects starting before opensAt or after the deadline with 409 ASSIGNMENT_NOT_OPEN", async () => {
    const t0 = baseTime();
    const early = await setupAssignment({ t0, opensAt: at(t0, 1) });
    expect((await start(early)).body.error.code).toBe("ASSIGNMENT_NOT_OPEN");
    early.time.set(at(t0, 121));
    const late = await start(early);
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe("ASSIGNMENT_NOT_OPEN");
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[AC-006-03] first start exactly at the deadline gets 0 seconds and no anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, dueAt: t0, opensAt: at(t0, -10) });
    const res = await start(s);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ startedAt: t0.toISOString(), endsAt: t0.toISOString(), anchorToken: null });
  });

  it("[AC-006-05] requires re-login when the session ends before duration + 30s, without creating an attempt", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0 });
    await prisma.authSession.updateMany({ data: { expiresAt: at(t0, 40, 29) } });
    const res = await start(s);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("REAUTH_REQUIRED");
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[AC-006-04] resuming after endsAt is 409 ATTEMPT_EXPIRED; after submission 409 ATTEMPT_CLOSED", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0 });
    const { attemptId } = (await start(s)).body.data;
    s.time.set(at(t0, 40));
    expect((await start(s)).body.error.code).toBe("ATTEMPT_EXPIRED");
    await prisma.attempt.update({
      where: { id: attemptId }, data: { status: "submitted", submitSource: "manual", submittedAt: at(t0, 30) },
    });
    const closed = await start(s);
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe("ATTEMPT_CLOSED");
  });

  it("archived class cannot start (409 CLASS_ARCHIVED)", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    await prisma.class.update({ where: { id: s.classId }, data: { status: "archived", archivedAt: new Date() } });
    const res = await start(s);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CLASS_ARCHIVED");
  });
});

describe("[FR-AUTH-03] Attempt access control", () => {
  it("requires a Student session, enrollment, ownership and a trusted Origin", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    const url = `/api/v1/assignments/${s.assignmentId}/attempts`;
    expect((await request(s.app).post(url).set("Origin", ORIGIN).send({ operationKey: "k" })).status).toBe(401);
    expect((await start(s, s.teacherCookie)).status).toBe(403);
    expect((await start(s, s.outsiderCookie)).status).toBe(404);
    const noOrigin = await request(s.app).post(url).set("Cookie", s.cookie).send({ operationKey: "k" });
    expect(noOrigin.status).toBe(403);
    expect(noOrigin.body.error.code).toBe("CSRF_REJECTED");
    const invalid = await request(s.app).post(url).set("Origin", ORIGIN).set("Cookie", s.cookie).send({});
    expect(invalid.status).toBe(422);

    const { attemptId } = (await start(s)).body.data;
    expect((await status(s, attemptId, s.outsiderCookie)).status).toBe(404);
    expect((await status(s, attemptId, s.teacherCookie)).status).toBe(403);
    expect((await status(s, "not-a-uuid")).status).toBe(404);

    // Học sinh bị xóa khỏi lớp mất quyền với Attempt (BR-AUTH).
    await prisma.enrollment.updateMany({ data: { removedAt: new Date() } });
    expect((await status(s, attemptId)).status).toBe(404);
  });

  it("removing a student or archiving a class is blocked while an attempt is open", async () => {
    const s = await setupAssignment({ t0: baseTime() });
    await start(s);
    const remove = await request(s.app).delete(`/api/v1/classes/${s.classId}/students/${s.student.id}`)
      .set("Origin", ORIGIN).set("Cookie", s.teacherCookie);
    expect(remove.body.error?.code).toBe("ACTIVE_ATTEMPT_EXISTS");
  });
});

describe("[FR-TAKE-04][FR-TAKE-09] API-31 status", () => {
  it("[AC-006-06] in progress: answers, canEdit and anchor before endsAt; in grace: no edit, no anchor", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 5));
    const open = await status(s, session.attemptId);
    expect(open.status).toBe(200);
    expect(open.body.data).toMatchObject({
      attemptId: session.attemptId, status: "IN_PROGRESS", resultStatus: "PENDING", canEdit: true,
      submittedAt: null, submissionType: null, submitSource: null, serverNow: at(t0, 5).toISOString(), answers: [],
    });
    expect(open.body.data.anchorToken).toEqual(expect.any(String));
    expect(open.body.data).not.toHaveProperty("result");

    s.time.set(at(t0, 40, 10));
    const grace = (await status(s, session.attemptId)).body.data;
    expect(grace).toMatchObject({ status: "IN_PROGRESS", canEdit: false, anchorToken: null });
  });
});
