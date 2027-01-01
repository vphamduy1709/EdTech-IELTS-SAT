// Hàm thuần cho phòng thi thật (T-028): quy đổi mốc giờ server và câu trả lời của API-28.
import type { ExamModel } from "../examModel.ts";
import type { DraftAnswer } from "../storage/localDraftStore.ts";
import type { AnswerChange, AnswerSnapshot } from "../storage/syncTypes.ts";
import type { AttemptTiming } from "./attempt.api.ts";

export interface LocalDeadline {
  /** Mốc kết thúc theo `performance.now()`. */
  endsAt: number;
  /** Hết 30 giây ân hạn theo `performance.now()`. */
  closeAt: number;
  /** Thời lượng bài (giây) theo server, để hiển thị gợi ý thời gian. */
  durationSeconds: number;
}

/**
 * Đổi `endsAt`/`closeAt` của server sang đồng hồ đơn điệu của trình duyệt (NFR-TIME-01, BR-TAKE-04):
 * còn lại = endsAt − serverNow, tính từ lúc nhận phản hồi. Không dùng giờ máy nên chỉnh đồng hồ máy không đổi được
 * thời gian còn lại; trễ mạng chỉ làm đồng hồ về 0 sớm hơn một chút (an toàn với cutoff của server).
 */
// AC: AC2-US-TAKE-01, AC3-US-TAKE-01
export function localDeadlineOf(timing: AttemptTiming, receivedAt: number): LocalDeadline {
  const serverNow = Date.parse(timing.serverNow);
  return {
    endsAt: receivedAt + (Date.parse(timing.endsAt) - serverNow),
    closeAt: receivedAt + (Date.parse(timing.closeAt) - serverNow),
    durationSeconds: Math.max(0, Math.round((Date.parse(timing.endsAt) - Date.parse(timing.startedAt)) / 1000)),
  };
}

/** AnswerSnapshot (API-28/31) → DraftAnswer theo dạng đề. */
// AC: AC1-US-TAKE-06, AC2-US-TAKE-06
export function draftsFromSnapshots(exam: ExamModel, snapshots: readonly AnswerSnapshot[]): Map<string, DraftAnswer> {
  const drafts = new Map<string, DraftAnswer>();
  for (const snapshot of snapshots) {
    drafts.set(snapshot.questionId, exam.skill === "writing" && snapshot.questionId === exam.essayQuestionId
      ? { kind: "writing", essay: snapshot.value ?? "" }
      : { kind: "reading", value: snapshot.value, markedForReview: snapshot.markedForReview });
  }
  return drafts;
}

/** Chữ ký của một lần nộp: giữ operationKey khi thử lại cùng nội dung (API contract §2), đổi key khi nội dung khác. */
// AC: AC3-US-TAKE-07
export const submitSignatureOf = (type: "MANUAL" | "AUTO", changes: readonly AnswerChange[]) =>
  `${type}|${changes.map((change) => `${change.clientId}:${change.clientSeq}`).join(",")}`;
