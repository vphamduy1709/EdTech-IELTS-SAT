import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import type { QuestionSpec } from "../exam/exam.student-view.js";
import { verifyAnchor } from "./anchor.js";
import { essayToStored, readingToStored, sameAnswer, type StoredResponse } from "./attempt.answers.js";
import { type AnswerRow, toAnswerSnapshot } from "./attempt.mapper.js";
import type { AnswerChange } from "./attempt.schema.js";

/**
 * Ghi đáp án theo giao thức API contract v1.1.1 §7.2 (FR-TAKE-06, NFR-REL-03, BR-TAKE-05/06).
 * Caller đã khóa Attempt (FOR UPDATE) và đọc `now` từ DB sau khi khóa, nên các batch chạy tuần tự.
 * - clientTs = iat của anchor đã ký + elapsedMs; không tin giờ máy client.
 * - Chỉ nhận change có clientTs < endsAt (cutoff nghiêm ngặt) và không vượt giờ nhận.
 * - LWW theo từng câu: clientTs lớn hơn mới ghi; bằng nhau thì DUPLICATE hoặc TIMESTAMP_CONFLICT.
 * - SEQUENCE_CONFLICT chỉ phát hiện trong cùng batch (spec 006 quyết định D-A1, chưa có bảng journal).
 */

export type ChangeStatus = "APPLIED" | "DUPLICATE" | "SUPERSEDED" | "REJECTED";
export type ChangeCode =
  | "CHANGE_AFTER_CUTOFF" | "INVALID_ANCHOR" | "INVALID_ANSWER"
  | "SEQUENCE_CONFLICT" | "TIMESTAMP_CONFLICT" | "FUTURE_TIMESTAMP";

export interface SyncContext {
  user: AuthUser;
  attempt: { id: string; endsAt: Date };
  now: Date;
  questions: Map<string, QuestionSpec>;
}

interface Decision {
  change: AnswerChange;
  status: ChangeStatus;
  code: ChangeCode | null;
  known: boolean;
}

function toStored(spec: QuestionSpec, change: AnswerChange): StoredResponse | null {
  if ("essay" in change) return spec.kind === "essay" ? essayToStored(change.essay) : null;
  return readingToStored(spec, change.value);
}

const flagOf = (change: AnswerChange) => ("essay" in change ? false : change.markedForReview);

export async function loadAnswerRows(attemptId: string, tx: Prisma.TransactionClient): Promise<Map<string, AnswerRow>> {
  const rows = await tx.attemptAnswer.findMany({
    where: { attemptId },
    select: { questionId: true, response: true, flagged: true, clientTs: true, clientSeq: true, serverUpdatedAt: true },
  });
  return new Map(rows.map((row) => [row.questionId, row]));
}

// AC: AC2-US-TAKE-01, AC3-US-TAKE-05, AC3-US-TAKE-06
export async function applyChanges(ctx: SyncContext, changes: AnswerChange[], tx: Prisma.TransactionClient) {
  const { user, attempt, now, questions } = ctx;
  const rows = await loadAnswerRows(attempt.id, tx);
  const sequences = new Map<string, string>();
  const decisions: Decision[] = [];
  let applied = false;

  for (const change of changes) {
    const spec = questions.get(change.questionId);
    const decide = (status: ChangeStatus, code: ChangeCode | null = null) =>
      decisions.push({ change, status, code, known: spec !== undefined });

    const claims = verifyAnchor(change.anchorToken);
    if (!claims || claims.a !== attempt.id || claims.u !== user.id || claims.o !== user.orgId
      || claims.end !== attempt.endsAt.getTime() || claims.iat > now.getTime()) {
      decide("REJECTED", "INVALID_ANCHOR");
      continue;
    }
    const stored = spec ? toStored(spec, change) : null;
    if (!stored) {
      decide("REJECTED", "INVALID_ANSWER");
      continue;
    }
    const flagged = flagOf(change);
    const seqKey = `${change.clientId}:${change.clientSeq}`;
    const payloadKey = JSON.stringify([change.questionId, stored, flagged, change.elapsedMs]);
    const previousPayload = sequences.get(seqKey);
    if (previousPayload !== undefined && previousPayload !== payloadKey) {
      decide("REJECTED", "SEQUENCE_CONFLICT");
      continue;
    }
    sequences.set(seqKey, payloadKey);

    const clientTs = new Date(claims.iat + change.elapsedMs);
    if (clientTs > now) {
      decide("REJECTED", "FUTURE_TIMESTAMP");
      continue;
    }
    if (clientTs >= attempt.endsAt) {
      decide("REJECTED", "CHANGE_AFTER_CUTOFF");
      continue;
    }

    const current = rows.get(change.questionId);
    const candidate = { response: stored, flagged };
    if (current && clientTs.getTime() === current.clientTs.getTime()) {
      if (sameAnswer(current, candidate)) decide("DUPLICATE");
      else decide("SUPERSEDED", "TIMESTAMP_CONFLICT");
      continue;
    }
    if (current && clientTs < current.clientTs) {
      decide("SUPERSEDED");
      continue;
    }

    const data = { response: stored, flagged, clientTs, clientSeq: change.clientSeq, serverUpdatedAt: now };
    await tx.attemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId: change.questionId } },
      create: { attemptId: attempt.id, questionId: change.questionId, ...data },
      update: data,
    });
    rows.set(change.questionId, { questionId: change.questionId, ...data });
    applied = true;
    decide("APPLIED");
  }

  if (applied) await tx.attempt.update({ where: { id: attempt.id }, data: { lastSyncedAt: now } });

  // canonical là dòng cuối cùng đã ghi của câu đó trong batch (§7.2), null với câu không thuộc đề.
  return decisions.map(({ change, status, code, known }) => {
    const row = known ? rows.get(change.questionId) : undefined;
    return {
      clientId: change.clientId,
      clientSeq: change.clientSeq,
      questionId: change.questionId,
      status,
      code,
      canonical: row ? toAnswerSnapshot(row, questions.get(change.questionId)) : null,
    };
  });
}

export type ChangeOutcome = Awaited<ReturnType<typeof applyChanges>>[number];
