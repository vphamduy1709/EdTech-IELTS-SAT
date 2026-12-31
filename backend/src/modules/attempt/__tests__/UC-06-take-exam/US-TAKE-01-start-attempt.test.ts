import { describe, expect, it } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { at, baseTime, OPTION_A, setupAssignment, start } from "../fixtures.js";

/** API-28 (startOrResume) và API-31 (getAttemptStatus): specs/006-attempt-engine US1, SEQ-11. */
describe("[UC-06][US-TAKE-01][FR-TAKE-01] bắt đầu lượt làm bài (API-28)", () => {
  it("[AC1-US-TAKE-01] first start returns 201 with DB times, a signed anchor and a safe exam without answer keys", async () => {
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

  it("[AC1-US-TAKE-01] endsAt is the earlier of start + duration and the deadline", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0, dueAt: at(t0, 20) });
    const res = await start(s);
    expect(res.body.data.endsAt).toBe(at(t0, 20).toISOString());
  });

  it("[AC5-US-TAKE-01] requires re-login when the session ends before duration + 30s, without creating an attempt", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ t0 });
    await prisma.authSession.updateMany({ data: { expiresAt: at(t0, 40, 29) } });
    const res = await start(s);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("REAUTH_REQUIRED");
    expect(await prisma.attempt.count()).toBe(0);
  });

  it("[AC4-US-TAKE-01] resuming after endsAt is 409 ATTEMPT_EXPIRED; after submission 409 ATTEMPT_CLOSED", async () => {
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
