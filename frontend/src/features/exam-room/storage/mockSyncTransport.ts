// Server giả cho Spike T-023: cài đặt đúng giao thức API-29 (API contract v1.1 §7.2) trong bộ nhớ
// để kiểm chứng phía client trước khi có backend thật (T-027). KHÔNG dùng ở production:
// anchor ở đây chỉ mã hóa base64, không có chữ ký.
import { classifyHttpFailure, SyncTransportError, type SyncTransport } from "./syncTransport.ts";
import type {
  AnswerChange, AnswerSnapshot, AttemptAnchor, ChangeOutcome, ChangeRejectCode, ChangeStatus, SyncAck, SyncInput,
} from "./syncTypes.ts";

const GRACE_MS = 30_000;

interface MockAttempt {
  startedAt: number;
  endsAt: number;
}

interface StoredRow {
  value: string | null;
  markedForReview: boolean;
  clientTs: number;
  clientSeq: number;
  serverUpdatedAt: number;
}

interface AnchorPayload {
  attemptId: string;
  issuedAt: number;
}

type Failure = "network" | { status: number; code: string };

const iso = (ms: number) => new Date(ms).toISOString();
const rowOf = (change: AnswerChange) => "essay" in change
  ? { value: change.essay, markedForReview: false }
  : { value: change.value, markedForReview: change.markedForReview };
const payloadOf = (change: AnswerChange) => JSON.stringify([change.questionId, rowOf(change)]);

export function encodeMockAnchor(payload: AnchorPayload): string {
  return `mock.${btoa(JSON.stringify(payload))}`;
}

function decodeMockAnchor(token: string): AnchorPayload | null {
  try {
    if (!token.startsWith("mock.")) return null;
    const parsed = JSON.parse(atob(token.slice(5))) as Partial<AnchorPayload>;
    return typeof parsed.attemptId === "string" && typeof parsed.issuedAt === "number" ? parsed as AnchorPayload : null;
  } catch {
    return null;
  }
}

export interface MockSyncTransportOptions {
  /** Thời lượng bài thi giả (mặc định 60 phút). */
  durationMs?: number;
  /** Giờ "server". Mặc định Date.now(); test truyền đồng hồ giả. */
  now?: () => number;
  /** Độ trễ giả lập cho mỗi request (ms). */
  latencyMs?: number;
}

export class MockSyncTransport implements SyncTransport {
  /** Đặt `false` để giả lập mất mạng; ngoài ra còn tôn trọng `navigator.onLine` của trình duyệt. */
  online = true;
  latencyMs: number;
  readonly requests: Array<{ attemptId: string; input: SyncInput; keepalive: boolean }> = [];
  private readonly durationMs: number;
  private readonly now: () => number;
  private readonly failures: Failure[] = [];
  private readonly attempts = new Map<string, MockAttempt>();
  private readonly rows = new Map<string, Map<string, StoredRow>>();
  private readonly journal = new Map<string, string>();
  private readonly operations = new Map<string, { payload: string; ack: SyncAck }>();

  constructor(options: MockSyncTransportOptions = {}) {
    this.durationMs = options.durationMs ?? 60 * 60 * 1000;
    this.now = options.now ?? (() => Date.now());
    this.latencyMs = options.latencyMs ?? 0;
  }

  /** Cho N request tiếp theo thất bại: "network" (mất mạng) hoặc mã HTTP cụ thể. */
  failNext(...failures: Failure[]): void {
    this.failures.push(...failures);
  }

  /** Các dòng đã commit, để test/demo đối chiếu "server có đủ câu trả lời". */
  committed(attemptId: string): AnswerSnapshot[] {
    return [...(this.rows.get(attemptId) ?? new Map()).entries()].map(([questionId, row]) => this.snapshot(questionId, row));
  }

  async resume(attemptId: string): Promise<AttemptAnchor> {
    await this.network();
    const attempt = this.attempt(attemptId);
    const now = this.now();
    return {
      attemptId,
      endsAt: iso(attempt.endsAt),
      serverNow: iso(now),
      closeAt: iso(attempt.endsAt + GRACE_MS),
      anchorToken: now < attempt.endsAt ? encodeMockAnchor({ attemptId, issuedAt: now }) : null,
    };
  }

  async sync(attemptId: string, input: SyncInput, options: { keepalive?: boolean } = {}): Promise<SyncAck> {
    this.requests.push({ attemptId, input, keepalive: options.keepalive ?? false });
    await this.network();
    const attempt = this.attempt(attemptId);
    const now = this.now();
    if (now > attempt.endsAt + GRACE_MS) throw new SyncTransportError("closed", "Grace expired", 409, "GRACE_EXPIRED");

    // Idempotency theo operationKey: cùng key + cùng payload trả lại ACK đã ghi; khác payload là 409.
    const operationId = `${attemptId}:${input.operationKey}`;
    const payload = JSON.stringify(input.changes);
    const previous = this.operations.get(operationId);
    if (previous) {
      if (previous.payload !== payload) throw new SyncTransportError("fatal", "Idempotency conflict", 409, "IDEMPOTENCY_CONFLICT");
      return previous.ack;
    }

    const rows = this.rows.get(attemptId) ?? new Map<string, StoredRow>();
    this.rows.set(attemptId, rows);
    const decided = input.changes.map((change) => this.apply(attemptId, attempt, rows, change, now));
    // `canonical` là dòng cuối cùng sau CẢ batch, không phải dòng tạm giữa chừng.
    const outcomes: ChangeOutcome[] = decided.map(({ change, status, code }) => {
      const row = rows.get(change.questionId);
      return {
        clientId: change.clientId,
        clientSeq: change.clientSeq,
        questionId: change.questionId,
        status,
        code,
        canonical: row ? this.snapshot(change.questionId, row) : null,
      };
    });
    const ack: SyncAck = {
      attemptId,
      startedAt: iso(attempt.startedAt),
      endsAt: iso(attempt.endsAt),
      serverNow: iso(now),
      closeAt: iso(attempt.endsAt + GRACE_MS),
      anchorToken: now < attempt.endsAt ? encodeMockAnchor({ attemptId, issuedAt: now }) : null,
      outcomes,
    };
    this.operations.set(operationId, { payload, ack });
    return ack;
  }

  private apply(attemptId: string, attempt: MockAttempt, rows: Map<string, StoredRow>, change: AnswerChange, now: number): {
    change: AnswerChange;
    status: ChangeStatus;
    code: ChangeRejectCode | null;
  } {
    const reject = (code: ChangeRejectCode) => ({ change, status: "REJECTED" as const, code });
    const anchor = decodeMockAnchor(change.anchorToken);
    if (!anchor || anchor.attemptId !== attemptId) return reject("INVALID_ANCHOR");
    if (!Number.isInteger(change.elapsedMs) || change.elapsedMs < 0) return reject("INVALID_ANSWER");

    const clientTs = anchor.issuedAt + change.elapsedMs;
    if (clientTs > now) return reject("FUTURE_TIMESTAMP");
    if (clientTs >= attempt.endsAt) return reject("CHANGE_AFTER_CUTOFF");

    const journalKey = `${attemptId}:${change.clientId}:${change.clientSeq}`;
    const payload = payloadOf(change);
    const seen = this.journal.get(journalKey);
    if (seen !== undefined && seen !== payload) return reject("SEQUENCE_CONFLICT");
    this.journal.set(journalKey, payload);

    // LWW nghiêm ngặt theo clientTs từng câu; không so clientSeq giữa các client.
    const stored = rows.get(change.questionId);
    const candidate = rowOf(change);
    if (!stored || clientTs > stored.clientTs) {
      rows.set(change.questionId, { ...candidate, clientTs, clientSeq: change.clientSeq, serverUpdatedAt: now });
      return { change, status: "APPLIED", code: null };
    }
    if (clientTs === stored.clientTs) {
      const same = stored.value === candidate.value && stored.markedForReview === candidate.markedForReview;
      return same ? { change, status: "DUPLICATE", code: null } : { change, status: "SUPERSEDED", code: "TIMESTAMP_CONFLICT" };
    }
    return { change, status: "SUPERSEDED", code: null };
  }

  private attempt(attemptId: string): MockAttempt {
    let attempt = this.attempts.get(attemptId);
    if (!attempt) {
      const startedAt = this.now();
      attempt = { startedAt, endsAt: startedAt + this.durationMs };
      this.attempts.set(attemptId, attempt);
    }
    return attempt;
  }

  private snapshot(questionId: string, row: StoredRow): AnswerSnapshot {
    return {
      questionId,
      value: row.value,
      markedForReview: row.markedForReview,
      clientTs: iso(row.clientTs),
      clientSeq: row.clientSeq,
      serverUpdatedAt: iso(row.serverUpdatedAt),
    };
  }

  private async network(): Promise<void> {
    if (this.latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, this.latencyMs));
    const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (!this.online || browserOffline) throw new TypeError("Failed to fetch");
    const failure = this.failures.shift();
    if (failure === "network") throw new TypeError("Failed to fetch");
    if (failure) {
      throw new SyncTransportError(classifyHttpFailure(failure.status, failure.code), `Mock HTTP ${failure.status}`, failure.status, failure.code);
    }
  }
}
