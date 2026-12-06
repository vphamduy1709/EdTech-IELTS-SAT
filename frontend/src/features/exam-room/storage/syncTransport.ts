// Cổng gọi server cho đồng bộ bài làm. Spike T-023 dùng MockSyncTransport; Sprint 2 (T-027/T-028)
// cài đặt bản HTTP gọi API-28/API-29/API-31 với cùng interface này.
import type { AttemptAnchor, SyncAck, SyncInput } from "./syncTypes.ts";

export interface SyncTransport {
  /** API-29 `POST /attempts/{attemptId}/sync`. `keepalive` dùng khi trang sắp đóng (body tối đa 64 KB). */
  sync(attemptId: string, input: SyncInput, options?: { keepalive?: boolean }): Promise<SyncAck>;
  /** API-28/API-31: lấy mốc giờ và anchor mới cho bài đang làm. */
  resume(attemptId: string): Promise<AttemptAnchor>;
}

/**
 * - `network`: không tới được server (mất mạng, timeout). Giữ nguyên operationKey khi thử lại.
 * - `retryable`: server trả 429/5xx. Chưa rõ kết quả nên cũng giữ operationKey.
 * - `auth`: 401, cần đăng nhập lại đúng tài khoản; giữ bản nháp trên máy.
 * - `closed`: 409 ATTEMPT_CLOSED / GRACE_EXPIRED, không gửi thêm được nữa.
 * - `fatal`: lỗi yêu cầu (400/403/404/413/422), thử lại y nguyên không có ích.
 */
export type SyncFailureKind = "network" | "retryable" | "auth" | "closed" | "fatal";

export class SyncTransportError extends Error {
  readonly kind: SyncFailureKind;
  readonly status: number | null;
  readonly code: string | null;

  constructor(kind: SyncFailureKind, message: string, status: number | null = null, code: string | null = null) {
    super(message);
    this.name = "SyncTransportError";
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

/** Phân loại lỗi HTTP của API-29 theo danh sách lỗi trong API contract v1.1. */
export function classifyHttpFailure(status: number, code: string | null): SyncFailureKind {
  if (status === 401) return "auth";
  if (status === 409 && (code === "ATTEMPT_CLOSED" || code === "GRACE_EXPIRED")) return "closed";
  if (status === 409 && code === "IDEMPOTENCY_CONFLICT") return "fatal";
  if (status === 429 || status >= 500) return "retryable";
  return "fatal";
}

export function failureKindOf(error: unknown): SyncFailureKind {
  if (error instanceof SyncTransportError) return error.kind;
  // fetch() báo lỗi mạng bằng TypeError; AbortError là timeout do client tự hủy.
  if (error instanceof TypeError || (error instanceof DOMException && error.name === "AbortError")) return "network";
  return "fatal";
}
