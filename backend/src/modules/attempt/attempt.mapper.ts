import type { Attempt, Prisma } from "@prisma/client";
import type { QuestionSpec } from "../exam/exam.student-view.js";
import { signAnchor } from "./anchor.js";
import { storedToWire } from "./attempt.answers.js";

/** Projection wire của AttemptManagement (API contract v1.1.1 §7.2 "Status mapping"). Không có đáp án đúng. */

export const GRACE_MS = 30_000;

export interface AnswerRow {
  questionId: string;
  response: Prisma.JsonValue;
  flagged: boolean;
  clientTs: Date;
  clientSeq: number;
  serverUpdatedAt: Date;
}

export function toAnswerSnapshot(row: AnswerRow, spec: QuestionSpec | undefined) {
  return {
    questionId: row.questionId,
    value: storedToWire(spec, row.response),
    markedForReview: row.flagged,
    clientTs: row.clientTs.toISOString(),
    clientSeq: row.clientSeq,
    serverUpdatedAt: row.serverUpdatedAt.toISOString(),
  };
}

export type AnswerSnapshot = ReturnType<typeof toAnswerSnapshot>;

export const closeAtOf = (endsAt: Date) => new Date(endsAt.getTime() + GRACE_MS);

/** Thời gian của Attempt và anchor mới; chỉ phát anchor khi còn sửa được (now < endsAt). */
export function timing(attempt: Pick<Attempt, "id" | "orgId" | "studentId" | "startedAt" | "endsAt">, now: Date, canEdit: boolean) {
  return {
    attemptId: attempt.id,
    startedAt: attempt.startedAt.toISOString(),
    endsAt: attempt.endsAt.toISOString(),
    serverNow: now.toISOString(),
    closeAt: closeAtOf(attempt.endsAt).toISOString(),
    anchorToken: canEdit
      ? signAnchor({ o: attempt.orgId, u: attempt.studentId, a: attempt.id, iat: now.getTime(), end: attempt.endsAt.getTime() })
      : null,
  };
}

const SUBMIT_SOURCE = { manual: "MANUAL", client_timeout: "CLIENT_TIMEOUT", server_close: "SERVER_CLOSE" } as const;
export type SubmitSource = keyof typeof SUBMIT_SOURCE;

export function submissionOf(source: string | null) {
  if (source === null) return { submissionType: null, submitSource: null };
  const submitSource = SUBMIT_SOURCE[source as SubmitSource];
  return { submissionType: submitSource === "MANUAL" ? "MANUAL" as const : "AUTO" as const, submitSource };
}

/** StudentResultDto: Reading đã chấm → GRADED; Writing chưa công bố → SUBMITTED (không lộ nháp). */
export function studentResult(
  attempt: Pick<Attempt, "id" | "rawScore" | "maxScore" | "band">,
  skill: "reading" | "writing",
) {
  if (skill === "reading") {
    return {
      attemptId: attempt.id,
      skill: "READING" as const,
      status: "GRADED" as const,
      rawCorrect: attempt.rawScore ?? 0,
      totalQuestions: attempt.maxScore ?? 0,
      band: attempt.band === null ? 0 : Number(attempt.band),
    };
  }
  // Writing đã công bố (WritingPublishedResult) do GradingManagement cung cấp ở API-35 (T-034/T-037).
  return { attemptId: attempt.id, skill: "WRITING" as const, status: "SUBMITTED" as const };
}
