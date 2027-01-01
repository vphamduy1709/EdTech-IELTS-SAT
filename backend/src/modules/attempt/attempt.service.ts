import { randomUUID } from "node:crypto";
import { Prisma, type Attempt } from "@prisma/client";
import { loadStudentAssignmentAccess, type StudentAssignmentAccess } from "../assignment/assignment.attempt-port.js";
import { isAssignmentStartOpen } from "../assignment/assignment.state.js";
import type { AuthUser } from "../auth/auth.types.js";
import { findUserFullName } from "../auth/auth.service.js";
import { loadStudentExam, type StudentExamView } from "../exam/exam.student-view.js";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";
import { assertCanFinalize, finalizeAttempt } from "./attempt.finalize.js";
import { closeAtOf, GRACE_MS, studentResult, submissionOf, timing, toAnswerSnapshot } from "./attempt.mapper.js";
import type { AttemptDeps } from "./attempt.ports.js";
import type { SubmitInput, SyncInput } from "./attempt.schema.js";
import { applyChanges, loadAnswerRows } from "./attempt.sync.js";

/** AttemptManagement: API-28..31 (specs/006-attempt-engine US1..US3; API contract v1.1.1 §7.2). */

type Tx = Prisma.TransactionClient;

async function lockAttemptRow(where: Prisma.Sql, tx: Tx): Promise<Attempt | null> {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM attempts WHERE ${where} FOR UPDATE`;
  return rows[0] ? tx.attempt.findUnique({ where: { id: rows[0].id } }) : null;
}

async function requireExam(access: StudentAssignmentAccess, tx: Tx): Promise<StudentExamView> {
  const view = await loadStudentExam(access.orgId, access.examId, tx);
  if (!view) throw errors.notFound();
  return view;
}

async function answerSnapshots(attemptId: string, view: StudentExamView, tx: Tx) {
  const rows = await loadAnswerRows(attemptId, tx);
  return [...rows.values()].map((row) => toAnswerSnapshot(row, view.questions.get(row.questionId)));
}

async function sessionBody(
  user: AuthUser, attempt: Attempt, access: StudentAssignmentAccess, now: Date, resumed: boolean, tx: Tx,
) {
  const view = await requireExam(access, tx);
  return {
    data: {
      ...timing(attempt, now, now < attempt.endsAt),
      resumed,
      candidateName: await findUserFullName(user.id, tx),
      exam: view.exam,
      answers: resumed ? await answerSnapshots(attempt.id, view, tx) : [],
    },
  };
}

/**
 * API-28. 201 chỉ khi INSERT thật sự tạo Attempt; Attempt đang làm trước endsAt trả 200 với cùng giờ và đáp án.
 * Gửi lại cùng operationKey không tạo lần mới (UNIQUE assignment/student) và trả snapshot hiện tại, không phát lại giờ cũ.
 */
// AC: AC1-US-TAKE-01, AC4-US-TAKE-01, AC5-US-TAKE-01, AC2-US-TAKE-06, AC1-US-ASG-02, AC4-US-CLS-01
export function startOrResume(user: AuthUser, assignmentId: string, deps: AttemptDeps) {
  return prisma.$transaction(async (tx) => {
    const access = await loadStudentAssignmentAccess(user, assignmentId, tx);
    if (!access) throw errors.notFound();
    const own = (id: string) => lockAttemptRow(
      Prisma.sql`assignment_id = ${id}::uuid AND student_id = ${user.id}::uuid`, tx,
    );

    const resume = async (attempt: Attempt) => {
      const now = await deps.clock.now(tx);
      if (attempt.status === "submitted") throw errors.attemptClosed();
      if (now >= attempt.endsAt) throw errors.attemptExpired();
      if (!access.classActive) throw errors.classArchived();
      return { status: 200, body: await sessionBody(user, attempt, access, now, true, tx) };
    };

    const existing = await own(assignmentId);
    if (existing) return resume(existing);

    const now = await deps.clock.now(tx);
    if (!access.classActive) throw errors.classArchived();
    if (!isAssignmentStartOpen(access.opensAt, access.dueAt, now)) throw errors.assignmentNotOpen();
    const durationMs = access.durationMinutes * 60_000;
    // Lần bắt đầu đầu tiên: phiên phải còn ít nhất durationMinutes + 30 giây (NFR-SEC-01, BR-AUTH-05).
    if (user.sessionExpiresAt.getTime() < now.getTime() + durationMs + GRACE_MS) throw errors.reauthRequired();

    const endsAt = new Date(Math.min(now.getTime() + durationMs, access.dueAt.getTime()));
    const inserted = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO attempts (id, org_id, assignment_id, student_id, status, started_at, ends_at, result_status, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${access.orgId}::uuid, ${assignmentId}::uuid, ${user.id}::uuid,
              'in_progress', ${now}, ${endsAt}, 'pending', ${now}, ${now})
      ON CONFLICT (assignment_id, student_id) DO NOTHING
      RETURNING id`;
    const attempt = await own(assignmentId);
    if (!attempt) throw errors.notFound();
    if (inserted.length === 0) return resume(attempt);
    return { status: 201, body: await sessionBody(user, attempt, access, now, false, tx) };
  });
}

async function loadOwnAttempt(user: AuthUser, attemptId: string, tx: Tx, lock: boolean) {
  const attempt = lock
    ? await lockAttemptRow(
      Prisma.sql`id = ${attemptId}::uuid AND org_id = ${user.orgId}::uuid AND student_id = ${user.id}::uuid`, tx,
    )
    : await tx.attempt.findFirst({ where: { id: attemptId, orgId: user.orgId, studentId: user.id } });
  if (!attempt) throw errors.notFound();
  const access = await loadStudentAssignmentAccess(user, attempt.assignmentId, tx);
  if (!access) throw errors.notFound();
  return { attempt, access };
}

/** Kiểm quyền trước khi replay kết quả API-30 đã lưu (chỉ trả lại khi vẫn còn quyền). */
export async function assertAttemptAccess(user: AuthUser, attemptId: string) {
  await prisma.$transaction((tx) => loadOwnAttempt(user, attemptId, tx, false));
}

/** API-31: chỉ đọc. Đang làm: đáp án đã lưu, canEdit trước endsAt; đã nộp: kết quả, không có đáp án. */
// AC: AC1-US-TAKE-06
export function getAttemptStatus(user: AuthUser, attemptId: string, deps: AttemptDeps) {
  return prisma.$transaction(async (tx) => {
    const { attempt, access } = await loadOwnAttempt(user, attemptId, tx, false);
    const view = await requireExam(access, tx);
    const now = await deps.clock.now(tx);
    const open = attempt.status === "in_progress";
    const canEdit = open && now < attempt.endsAt && access.classActive;
    const submitted = open ? null : attempt.submittedAt;
    return {
      ...timing(attempt, now, canEdit),
      status: open ? "IN_PROGRESS" as const : "SUBMITTED" as const,
      resultStatus: attempt.resultStatus === "graded" ? "GRADED" as const : "PENDING" as const,
      submittedAt: submitted ? submitted.toISOString() : null,
      ...submissionOf(attempt.submitSource),
      canEdit,
      answers: open ? await answerSnapshots(attempt.id, view, tx) : [],
      ...(open ? {} : { result: studentResult(attempt, view.skill) }),
    };
  });
}

/**
 * API-29 trong transaction của runIdempotent (FR-TAKE-06, NFR-REL-01..03, SEQ-12). Khóa Attempt, đọc giờ DB sau khóa,
 * áp change theo LWW (cùng applyChanges với API-30). Đã nộp → 409 ATTEMPT_CLOSED (kiểm trước); giờ nhận > closeAt →
 * 409 GRACE_EXPIRED. ACK trả sau commit; anchor mới chỉ khi còn sửa được (giống API-31).
 */
// AC: AC4-US-TAKE-05, AC3-US-TAKE-08
export async function syncAnswers(user: AuthUser, attemptId: string, input: SyncInput, deps: AttemptDeps, tx: Tx) {
  const { attempt, access } = await loadOwnAttempt(user, attemptId, tx, true);
  const now = await deps.clock.now(tx);
  if (attempt.status === "submitted") throw errors.attemptClosed();
  if (now > closeAtOf(attempt.endsAt)) throw errors.graceExpired();
  const view = await requireExam(access, tx);
  const outcomes = await applyChanges({ user, attempt, now, questions: view.questions }, input.changes, tx);
  return { ...timing(attempt, now, now < attempt.endsAt && access.classActive), outcomes };
}

type SyncAck = Awaited<ReturnType<typeof syncAnswers>>;

/**
 * Replay API-29 cùng operationKey (API contract v1.1.1 §2, §7.2): không ghi lại, giữ status/code đã ghi nhưng
 * `canonical`, `serverNow`, `anchorToken` lấy mới. Replay không phải lần nhận mới nên không kiểm closeAt;
 * Attempt đã đóng thì không còn canonical để trả → 409 ATTEMPT_CLOSED.
 */
// AC: AC5-US-TAKE-05
export function refreshSyncAck(user: AuthUser, attemptId: string, stored: SyncAck, deps: AttemptDeps) {
  return prisma.$transaction(async (tx) => {
    const { attempt, access } = await loadOwnAttempt(user, attemptId, tx, false);
    if (attempt.status === "submitted") throw errors.attemptClosed();
    const now = await deps.clock.now(tx);
    const view = await requireExam(access, tx);
    const rows = await loadAnswerRows(attempt.id, tx);
    const outcomes = stored.outcomes.map((outcome) => {
      const spec = view.questions.get(outcome.questionId);
      const row = spec ? rows.get(outcome.questionId) : undefined;
      return { ...outcome, canonical: row ? toAnswerSnapshot(row, spec) : null };
    });
    return { ...timing(attempt, now, now < attempt.endsAt && access.classActive), outcomes };
  });
}

/**
 * API-30 trong transaction của runIdempotent. Nhận change chờ theo cùng LWW, rồi đóng Attempt một lần.
 * Trước endsAt: MANUAL → manual. Từ endsAt tới closeAt: client_timeout. Sau closeAt: 409 GRACE_EXPIRED.
 */
// AC: AC2-US-TAKE-07, AC2-US-TAKE-08, AC3-US-TAKE-08, AC4-US-TAKE-08
export async function submitAttempt(user: AuthUser, attemptId: string, input: SubmitInput, deps: AttemptDeps, tx: Tx) {
  const { attempt, access } = await loadOwnAttempt(user, attemptId, tx, true);
  const now = await deps.clock.now(tx);
  if (attempt.status === "submitted") throw errors.attemptClosed();
  if (now > closeAtOf(attempt.endsAt)) throw errors.graceExpired();
  if (input.submissionType === "AUTO" && now < attempt.endsAt) {
    throw errors.validation([
      { path: "/submissionType", code: "AUTO_BEFORE_END", message: "Chỉ tự nộp khi đã hết giờ làm bài." },
    ]);
  }
  const view = await requireExam(access, tx);
  assertCanFinalize(view.skill, deps.readingGrader);

  const outcomes = await applyChanges({ user, attempt, now, questions: view.questions }, input.changes, tx);
  const source = now < attempt.endsAt ? "manual" as const : "client_timeout" as const;
  const result = await finalizeAttempt(
    attempt, { source, now, skill: view.skill, examId: access.examId, grader: deps.readingGrader }, tx,
  );
  return {
    attemptId: attempt.id,
    submittedAt: now.toISOString(),
    ...submissionOf(source) as { submissionType: "MANUAL" | "AUTO"; submitSource: "MANUAL" | "CLIENT_TIMEOUT" },
    result,
    outcomes,
  };
}
