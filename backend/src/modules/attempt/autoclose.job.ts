import { Prisma } from "@prisma/client";
import { findAssignmentExam } from "../assignment/assignment.attempt-port.js";
import { findExamSkill } from "../exam/exam.student-view.js";
import { prisma } from "../../shared/db/prisma.js";
import { finalizeAttempt } from "./attempt.finalize.js";
import { GRACE_MS } from "./attempt.mapper.js";
import type { AttemptDeps } from "./attempt.ports.js";

/**
 * Job tự đóng bài (FR-TAKE-09, NFR-TIME-02, BR-TAKE-06, SEQ-14): đóng Attempt in_progress khi
 * ends_at + 30 giây < giờ DB, bằng bản lưu cuối, submit_source = server_close. Không có endpoint HTTP.
 * Mỗi Attempt một transaction, khóa FOR UPDATE SKIP LOCKED nên chạy song song với API-30 vẫn chỉ đóng một lần.
 */

const BATCH = 200;

// AC: AC1-US-TAKE-08, AC4-US-TAKE-08, AC5-US-TAKE-08
async function closeOne(attemptId: string, deps: AttemptDeps): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM attempts WHERE id = ${attemptId}::uuid AND status = 'in_progress'
      FOR UPDATE SKIP LOCKED`;
    if (rows.length === 0) return false;
    const attempt = await tx.attempt.findUniqueOrThrow({ where: { id: attemptId } });
    const now = await deps.clock.now(tx);
    if (attempt.endsAt.getTime() + GRACE_MS >= now.getTime()) return false;
    const assignment = await findAssignmentExam(attempt.assignmentId, tx);
    const skill = assignment ? await findExamSkill(assignment.examId, tx) : null;
    if (!assignment || !skill) return false;
    // Chưa có H2: để bài Reading mở, job sau sẽ đóng khi đã lắp ReadingGraderPort.
    if (skill === "reading" && !deps.readingGrader) return false;
    await finalizeAttempt(
      attempt, { source: "server_close", now, skill, examId: assignment.examId, grader: deps.readingGrader }, tx,
    );
    return true;
  });
}

/** Một lượt quét; trả số Attempt đã đóng. Lỗi của một Attempt không chặn các Attempt khác. */
export async function closeExpiredAttempts(deps: AttemptDeps): Promise<number> {
  const now = await deps.clock.now(prisma);
  const cutoff = new Date(now.getTime() - GRACE_MS);
  const candidates = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
    SELECT id FROM attempts WHERE status = 'in_progress' AND ends_at < ${cutoff}
    ORDER BY ends_at LIMIT ${BATCH}`);
  let closed = 0;
  for (const { id } of candidates) {
    try {
      if (await closeOne(id, deps)) closed += 1;
    } catch (err) {
      console.error("autoclose: không đóng được Attempt", id, err instanceof Error ? err.message : err);
    }
  }
  return closed;
}

/** Gọi từ server.ts (không gọi trong createApp). Chạy một lượt ngay khi khởi động để xử lý bài quá hạn lúc server tắt. */
export function startAutoCloseJob(deps: AttemptDeps, intervalMs = Number(process.env.ATTEMPT_AUTOCLOSE_INTERVAL_MS ?? 15_000)) {
  const every = Number.isFinite(intervalMs) ? Math.min(Math.max(intervalMs, 15_000), 30_000) : 15_000;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await closeExpiredAttempts(deps);
    } catch (err) {
      console.error("autoclose: lượt quét lỗi", err instanceof Error ? err.message : err);
    } finally {
      running = false;
    }
  };
  void tick();
  const timer = setInterval(() => void tick(), every);
  timer.unref();
  return () => clearInterval(timer);
}
