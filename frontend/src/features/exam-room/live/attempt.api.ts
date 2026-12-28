// API-28..31 cho phòng thi thật (T-028), theo API contract v1.1.1 §7.2 và specs/006-attempt-engine.
// Không dùng apiRequest chung vì phòng thi cần:
// - tự xử lý 401 (giữ bài trên máy, mời đăng nhập lại) thay vì xóa phiên ngay;
// - `fetch(..., { keepalive: true })` khi trang sắp đóng (ADR T-023 D8);
// - phân loại lỗi mạng / server để hàng đợi đồng bộ quyết định thử lại (ADR D6).
import { API_BASE } from "../../../lib/api-client.ts";
import { classifyHttpFailure, SyncTransportError } from "../storage/syncTransport.ts";
import type { AnswerChange, AnswerSnapshot, ChangeOutcome, SyncAck, SyncInput } from "../storage/syncTypes.ts";

export type SafeReadingQuestion =
  | { id: string; number: number; type: "MULTIPLE_CHOICE"; content: string; options: Array<{ id: string; text: string }> }
  | { id: string; number: number; type: "TRUE_FALSE_NOT_GIVEN"; content: string; variant: "TFNG" | "YNNG" }
  | { id: string; number: number; type: "GAP_FILL"; content: string; wordLimit: number };

export type SafeExamDto =
  | {
    examId: string;
    title: string;
    skill: "READING";
    passages: Array<{
      id: string;
      title: string;
      content: string;
      groups: Array<{ id: string; instructions: string; sharedContent?: string; questions: SafeReadingQuestion[] }>;
    }>;
  }
  | { examId: string; title: string; skill: "WRITING"; prompt: string; minWords: number; essayQuestionId: string };

/** Mốc giờ do server quyết định; `anchorToken = null` khi không còn sửa được. */
export interface AttemptTiming {
  attemptId: string;
  startedAt: string;
  endsAt: string;
  serverNow: string;
  closeAt: string;
  anchorToken: string | null;
}

/** API-28 `AttemptSessionDto`. */
export interface AttemptSession extends AttemptTiming {
  resumed: boolean;
  candidateName: string;
  exam: SafeExamDto;
  answers: AnswerSnapshot[];
}

export type StudentResult =
  | { attemptId: string; skill: "READING"; status: "GRADED"; rawCorrect: number; totalQuestions: number; band: number }
  | { attemptId: string; skill: "WRITING"; status: "SUBMITTED" | "GRADED"; band?: number };

/** API-31 `AttemptStatusView`. */
export interface AttemptStatusView extends AttemptTiming {
  status: "IN_PROGRESS" | "SUBMITTED";
  resultStatus: "PENDING" | "GRADED";
  submittedAt: string | null;
  submissionType: "MANUAL" | "AUTO" | null;
  submitSource: "MANUAL" | "CLIENT_TIMEOUT" | "SERVER_CLOSE" | null;
  canEdit: boolean;
  answers: AnswerSnapshot[];
  result?: StudentResult;
}

export interface SubmitInput {
  operationKey: string;
  changes: AnswerChange[];
  submissionType: "MANUAL" | "AUTO";
}

/** API-30 `SubmitResult`. */
export interface SubmitResult {
  attemptId: string;
  submittedAt: string;
  submissionType: "MANUAL" | "AUTO";
  submitSource: "MANUAL" | "CLIENT_TIMEOUT";
  result: StudentResult;
  outcomes: ChangeOutcome[];
}

export const DEFAULT_TIMEOUT_MS = 15_000;

interface CallOptions {
  method?: "GET" | "POST";
  body?: unknown;
  keepalive?: boolean;
  timeoutMs?: number;
}

/**
 * Gọi API cùng origin với cookie phiên. Lỗi luôn là SyncTransportError:
 * - không tới được server (TypeError) hoặc quá thời gian chờ → `network`;
 * - HTTP lỗi → phân loại theo classifyHttpFailure (401 → `auth`, 409 đóng bài → `closed`, 429/5xx → `retryable`).
 */
export async function attemptCall<T>(path: string, { method = "GET", body, keepalive, timeoutMs = DEFAULT_TIMEOUT_MS }: CallOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      keepalive,
      signal: controller.signal,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new SyncTransportError("network", message || "Không kết nối được máy chủ");
  } finally {
    clearTimeout(timer);
  }
  const json = await response.json().catch(() => ({})) as { data?: T; error?: { code?: string; message?: string } };
  if (!response.ok) {
    const code = json.error?.code ?? null;
    throw new SyncTransportError(
      classifyHttpFailure(response.status, code),
      json.error?.message ?? `HTTP ${response.status}`,
      response.status,
      code,
    );
  }
  if (json.data === undefined) throw new SyncTransportError("fatal", "Phản hồi máy chủ thiếu dữ liệu.", response.status);
  return json.data;
}

const enc = encodeURIComponent;

/** API-28: bắt đầu hoặc vào lại đúng lượt làm bài (FR-TAKE-01, FR-TAKE-07). */
export const startAttempt = (assignmentId: string, operationKey: string) =>
  attemptCall<AttemptSession>(`/assignments/${enc(assignmentId)}/attempts`, { method: "POST", body: { operationKey } });

/** API-29: đồng bộ nền. */
export const syncAttempt = (attemptId: string, input: SyncInput, keepalive = false) =>
  attemptCall<SyncAck>(`/attempts/${enc(attemptId)}/sync`, { method: "POST", body: input, keepalive });

/** API-30: nộp bài (chủ động hoặc tự nộp khi hết giờ). */
export const submitAttempt = (attemptId: string, input: SubmitInput) =>
  attemptCall<SubmitResult>(`/attempts/${enc(attemptId)}/submit`, { method: "POST", body: input });

/** API-31: trạng thái, câu trả lời đã lưu và anchor mới. */
export const getAttemptStatus = (attemptId: string) =>
  attemptCall<AttemptStatusView>(`/attempts/${enc(attemptId)}/status`);
