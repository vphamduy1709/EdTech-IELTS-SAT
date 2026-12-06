// Kiểu dữ liệu đồng bộ bài làm theo API contract v1.1.1 (API-29 `syncAnswers`, §7.2).
// Giữ đúng tên field trên wire để Sprint 2 (T-027/T-028) chỉ cần thay transport giả bằng API thật.

/** ReadingChange: gửi nguyên dòng của câu; `value = null` để xóa đáp án. */
export interface ReadingChange {
  clientId: string;
  clientSeq: number;
  anchorToken: string;
  elapsedMs: number;
  questionId: string;
  value: string | null;
  markedForReview: boolean;
}

/** WritingChange: gửi nguyên bài luận; `questionId` là essayQuestionId ổn định. */
export interface WritingChange {
  clientId: string;
  clientSeq: number;
  anchorToken: string;
  elapsedMs: number;
  questionId: string;
  essay: string;
}

export type AnswerChange = ReadingChange | WritingChange;

/** SyncInput (API-29 request). */
export interface SyncInput {
  operationKey: string;
  changes: AnswerChange[];
}

/** AnswerSnapshot: dòng đã commit trên server. Writing dùng `value` là bài luận. Không có đáp án đúng/sai. */
export interface AnswerSnapshot {
  questionId: string;
  value: string | null;
  markedForReview: boolean;
  clientTs: string;
  clientSeq: number;
  serverUpdatedAt: string;
}

export type ChangeStatus = "APPLIED" | "DUPLICATE" | "SUPERSEDED" | "REJECTED";

export type ChangeRejectCode =
  | "CHANGE_AFTER_CUTOFF"
  | "INVALID_ANCHOR"
  | "INVALID_ANSWER"
  | "SEQUENCE_CONFLICT"
  | "TIMESTAMP_CONFLICT"
  | "FUTURE_TIMESTAMP";

/** ChangeOutcome: một kết quả cho mỗi change gửi lên, đúng thứ tự input. */
export interface ChangeOutcome {
  clientId: string;
  clientSeq: number;
  questionId: string;
  status: ChangeStatus;
  code: ChangeRejectCode | null;
  canonical: AnswerSnapshot | null;
}

/** SyncAck (API-29 200). `anchorToken = null` khi đã hết giờ hoặc bài đã đóng. */
export interface SyncAck {
  attemptId: string;
  startedAt: string;
  endsAt: string;
  serverNow: string;
  closeAt: string;
  anchorToken: string | null;
  outcomes: ChangeOutcome[];
}

/** Phần mốc thời gian mà API-28/API-31 trả về; đủ để phòng thi gắn lại anchor. */
export interface AttemptAnchor {
  attemptId: string;
  endsAt: string;
  serverNow: string;
  closeAt: string;
  anchorToken: string | null;
}
