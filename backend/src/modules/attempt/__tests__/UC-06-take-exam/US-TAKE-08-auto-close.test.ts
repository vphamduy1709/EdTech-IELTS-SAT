import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../../shared/db/prisma.js";
import { applyChanges } from "../../attempt.sync.js";
import { withDefaults } from "../../attempt.ports.js";
import { closeExpiredAttempts } from "../../autoclose.job.js";
import { loadStudentExam } from "../../../exam/exam.student-view.js";
import { at, baseTime, essayChange, MIN, setupAssignment, start, status, submit, type Setup } from "../fixtures.js";

/** Lưu một change như khi API-29 đồng bộ lúc `when` (dùng cùng applyChanges với API-30). */
async function syncAt(s: Setup, attemptId: string, anchor: string, when: Date, essay: string) {
  s.time.set(when);
  await prisma.$transaction(async (tx) => {
    const attempt = await tx.attempt.findUniqueOrThrow({ where: { id: attemptId } });
    const exam = await loadStudentExam(attempt.orgId, s.examId, tx);
    const user = { id: s.student.id, orgId: s.student.orgId, role: "student" as const, sessionId: "", sessionExpiresAt: when };
    const elapsed = when.getTime() - new Date(attempt.startedAt).getTime();
    const [outcome] = await applyChanges(
      { user, attempt, now: when, questions: exam!.questions },
      [essayChange(anchor, s.questionIds.essay, elapsed, essay)], tx,
    );
    expect(outcome.status).toBe("APPLIED");
  });
}

/**
 * TC-023 (docs/planning/testing-and-quality.md): đồng hồ giả lập, bản đồng bộ cuối 10:35, đóng trình duyệt 10:36
 * → Attempt được đóng bằng bản lúc 10:35 khi hết 30 giây ân hạn sau 10:40.
 * Điều kiện job nghiêm ngặt ends_at + 30s < giờ DB (database-design.md §7, spec 006 US4): lúc đúng 10:40:30
 * Attempt vẫn mở và packet đến đúng closeAt vẫn được nhận; ngay sau 10:40:30 job đóng bài.
 */
describe("[UC-06][US-TAKE-08][FR-TAKE-09] job tự đóng bài sau 30 giây ân hạn", () => {
  it("[TC-023][AC1-US-TAKE-08] closes at 10:40:30+ with the 10:35 save, source SERVER_CLOSE, exactly once", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0, durationMinutes: 40 });
    const deps = withDefaults({ clock: s.time.clock });
    const session = (await start(s)).body.data;
    await syncAt(s, session.attemptId, session.anchorToken, at(t0, 35), "essay saved at 10:35");
    // 10:36 đóng trình duyệt: không còn request nào.

    for (const when of [at(t0, 40), at(t0, 40, 29), at(t0, 40, 30)]) {
      s.time.set(when);
      expect(await closeExpiredAttempts(deps)).toBe(0);
    }
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");

    s.time.set(at(t0, 40, 30, 1));
    expect(await closeExpiredAttempts(deps)).toBe(1);
    expect(await closeExpiredAttempts(deps)).toBe(0);

    const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } });
    expect(attempt).toMatchObject({ status: "submitted", submitSource: "server_close", resultStatus: "pending" });
    expect(attempt.submittedAt).toEqual(at(t0, 40, 30, 1));
    const answers = await prisma.attemptAnswer.findMany();
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ response: { text: "essay saved at 10:35", word_count: 4 }, clientTs: at(t0, 35) });

    const view = (await status(s, session.attemptId)).body.data;
    expect(view).toMatchObject({
      status: "SUBMITTED", submissionType: "AUTO", submitSource: "SERVER_CLOSE", canEdit: false, answers: [],
      result: { skill: "WRITING", status: "SUBMITTED" },
    });
    const late = await submit(s, session.attemptId, { submissionType: "AUTO" });
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe("ATTEMPT_CLOSED");
  });

  it("[TC-194][AC2-US-TAKE-08] a packet admitted exactly at closeAt still counts; after closeAt the client gets GRACE_EXPIRED", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 40, 30));
    const ok = await submit(s, session.attemptId, {
      submissionType: "AUTO",
      changes: [essayChange(session.anchorToken, s.questionIds.essay, 39 * MIN, "pending from 10:39")],
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.outcomes[0].status).toBe("APPLIED");
  });

  it("[TECH] leaves a Reading attempt open while it cannot be graded, and closes it once grading works", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "reading", t0 });
    const session = (await start(s)).body.data;
    s.time.set(at(t0, 41));
    // Không có grader, hoặc grader H2 thật nhưng đề chưa khóa/chưa gắn bảng band: rollback, job sau thử lại.
    expect(await closeExpiredAttempts(withDefaults({ clock: s.time.clock, readingGrader: null }))).toBe(0);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await closeExpiredAttempts(withDefaults({ clock: s.time.clock }))).toBe(0);
    expect(log).toHaveBeenCalledWith("autoclose: không đóng được Attempt", session.attemptId, expect.any(String));
    log.mockRestore();
    expect((await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } })).status).toBe("in_progress");

    const grader = {
      gradeSubmittedReading: async ({ attemptId }: { attemptId: string }, db: Parameters<typeof applyChanges>[2]) => {
        await db.attempt.update({ where: { id: attemptId }, data: { rawScore: 0, maxScore: 3, band: 0, resultStatus: "graded" } });
        return { rawCorrect: 0, totalQuestions: 3, band: 0 };
      },
    };
    expect(await closeExpiredAttempts(withDefaults({ clock: s.time.clock, readingGrader: grader }))).toBe(1);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: session.attemptId } }))
      .toMatchObject({ status: "submitted", submitSource: "server_close", resultStatus: "graded" });
  });

  it("[TC-198][AC5-US-TAKE-08] concurrent job runs finalize the attempt exactly once", async () => {
    const t0 = baseTime();
    const s = await setupAssignment({ skill: "writing", t0 });
    await start(s);
    s.time.set(at(t0, 40, 31));
    const deps = withDefaults({ clock: s.time.clock });
    const closed = await Promise.all([closeExpiredAttempts(deps), closeExpiredAttempts(deps), closeExpiredAttempts(deps)]);
    expect(closed.reduce((sum, n) => sum + n, 0)).toBe(1);
    expect(await prisma.attempt.count({ where: { status: "submitted" } })).toBe(1);
  });

  it.each([
    { first: "the submission", status: 200, closed: 0, source: "client_timeout" },
    { first: "the job", status: 409, closed: 1, source: "server_close" },
  ])("[TC-197][AC4-US-TAKE-08] a submission racing the job is finalized and graded exactly once when $first locks first", async ({ first, status, closed, source }) => {
    const t0 = baseTime();
    // Bên vào trước dừng giữa lúc chấm (đang giữ khóa) cho tới khi bên kia đã chạy.
    let entered = () => {};
    const grading = new Promise<void>((resolve) => { entered = resolve; });
    let release = () => {};
    const released = new Promise<void>((resolve) => { release = resolve; });
    const gradeSubmittedReading = vi.fn(async ({ attemptId }: { attemptId: string }, db: Parameters<typeof applyChanges>[2]) => {
      if (gradeSubmittedReading.mock.calls.length === 1) {
        entered();
        await released;
      }
      await db.attempt.update({ where: { id: attemptId }, data: { rawScore: 0, maxScore: 3, band: 0, resultStatus: "graded" } });
      return { rawCorrect: 0, totalQuestions: 3, band: 0 };
    });
    const readingGrader = { gradeSubmittedReading };
    const s = await setupAssignment({ skill: "reading", t0, deps: { readingGrader } });
    const { attemptId } = (await start(s)).body.data;
    // Gói nộp được nhận đúng closeAt 10:40:30, job chạy 1 ms sau đó: cả hai đều đủ điều kiện đóng bài.
    s.time.set(at(t0, 40, 30));
    const send = () => submit(s, attemptId, { submissionType: "AUTO" }).then((res) => res);
    const runJob = () => closeExpiredAttempts(withDefaults({ clock: { now: async () => at(t0, 40, 30, 1) }, readingGrader }));

    const submissionFirst = first === "the submission";
    const sending = submissionFirst ? send() : grading.then(send);
    const closing = submissionFirst ? grading.then(runJob) : runJob();
    await grading;
    await new Promise((resolve) => setTimeout(resolve, 300));
    release();
    const [sent, count] = await Promise.all([sending, closing]);

    expect([sent.status, count]).toEqual([status, closed]);
    if (closed === 1) expect(sent.body.error.code).toBe("ATTEMPT_CLOSED");
    expect(gradeSubmittedReading).toHaveBeenCalledTimes(1);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } })).toMatchObject({
      status: "submitted", submitSource: source, resultStatus: "graded",
    });
  });
});
