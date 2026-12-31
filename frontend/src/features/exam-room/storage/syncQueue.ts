// Spike T-023: hàng đợi đồng bộ nền giữa bản nháp trên máy (DraftStore) và API-29.
// Mục tiêu NFR-REL-01/02: change được gửi trong <= 10 giây khi có mạng; mất mạng thì giữ trên máy và
// tự gửi lại khi có mạng. Quy tắc (API contract v1.1 §7.2):
// - Chỉ một request đồng bộ tại một thời điểm (single-flight); change mới trong lúc đó sẽ đi ở lượt sau.
// - Không xóa change nào khi chưa có ACK; ACK cũ không đè change mới hơn (xem reduceOutcome).
// - Lỗi mạng / 5xx: thử lại với CÙNG operationKey nếu batch không đổi (server nhận ra là cùng yêu cầu).
// - Trước khi rời trang: gửi best-effort bằng fetch keepalive, không giả định là thành công.
import type { DraftScope, DraftStore, LocalDraftRecord, OutcomeResult } from "./localDraftStore.ts";
import { failureKindOf, type SyncFailureKind, type SyncTransport } from "./syncTransport.ts";
import type { AnswerChange, SyncAck } from "./syncTypes.ts";

export type SyncPhase = "idle" | "scheduled" | "syncing" | "retrying" | "offline" | "stopped";

export interface SyncState {
  phase: SyncPhase;
  pending: number;
  lastSyncedAt: number | null;
  lastError: string | null;
  stopReason: Exclude<SyncFailureKind, "network" | "retryable"> | null;
}

interface Scheduler {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface SyncQueueOptions {
  store: DraftStore;
  scope: DraftScope;
  transport: SyncTransport;
  /** Thời gian gom change trước khi gửi. Change đầu tiên đặt hạn, change sau không đẩy lùi hạn. */
  flushDelayMs?: number;
  /** Lùi dần khi lỗi; phần tử cuối dùng cho mọi lần thử sau. Tổng 3 lần đầu vẫn nằm trong 10 giây. */
  retryDelaysMs?: readonly number[];
  maxBatchSize?: number;
  /** Giới hạn body của fetch keepalive là 64 KB (tổng các request keepalive đang chờ). */
  keepaliveMaxBytes?: number;
  isOnline?: () => boolean;
  scheduler?: Scheduler;
  onState?: (state: SyncState) => void;
  onAck?: (ack: SyncAck, result: OutcomeResult) => void;
}

export const DEFAULT_FLUSH_DELAY_MS = 1000;
export const DEFAULT_RETRY_DELAYS_MS = [1000, 2000, 4000, 5000] as const;

export function toChange(record: LocalDraftRecord): AnswerChange {
  const base = {
    clientId: record.clientId,
    clientSeq: record.clientSeq,
    anchorToken: record.anchorToken,
    elapsedMs: record.elapsedMs,
    questionId: record.questionId,
  };
  return record.answer.kind === "writing"
    ? { ...base, essay: record.answer.essay }
    : { ...base, value: record.answer.value, markedForReview: record.answer.markedForReview };
}

const signatureOf = (changes: readonly AnswerChange[]) => changes.map((c) => `${c.clientId}:${c.clientSeq}`).join(",");

// AC: AC1-US-TAKE-05, AC2-US-TAKE-05, AC5-US-TAKE-05, AC1-US-TAKE-06
export class SyncQueue {
  private readonly options: Required<Omit<SyncQueueOptions, "onState" | "onAck">> & Pick<SyncQueueOptions, "onState" | "onAck">;
  private state: SyncState = { phase: "idle", pending: 0, lastSyncedAt: null, lastError: null, stopReason: null };
  private timer: unknown = null;
  private inFlight: Promise<void> | null = null;
  private rerun = false;
  private failures = 0;
  private retry: { key: string; signature: string } | null = null;
  /** Bản sao đồng bộ các change đang chờ, để `pagehide` gửi được mà không phải chờ IndexedDB. */
  private pendingCache = new Map<string, LocalDraftRecord>();
  private disposed = false;

  constructor(options: SyncQueueOptions) {
    this.options = {
      flushDelayMs: DEFAULT_FLUSH_DELAY_MS,
      retryDelaysMs: DEFAULT_RETRY_DELAYS_MS,
      maxBatchSize: 100,
      keepaliveMaxBytes: 60_000,
      isOnline: () => typeof navigator === "undefined" || navigator.onLine !== false,
      scheduler: { setTimeout: (cb, ms) => globalThis.setTimeout(cb, ms), clearTimeout: (h) => globalThis.clearTimeout(h as number) },
      ...options,
    };
  }

  get snapshot(): SyncState {
    return this.state;
  }

  /** Đọc lại hàng chờ từ DraftStore (sau khi mở trang) và lên lịch gửi nếu còn change chưa đồng bộ. */
  async resume(): Promise<void> {
    await this.refreshPending();
    if (this.state.pending > 0) this.schedule(0);
  }

  /** Gọi ngay sau khi một change đã ghi xong xuống máy. */
  notifyChange(record: LocalDraftRecord): void {
    if (this.disposed) return;
    this.pendingCache.set(record.key, record);
    this.setState({ pending: this.pendingCache.size });
    if (this.state.phase === "stopped") return;
    if (this.inFlight) {
      this.rerun = true;
      return;
    }
    if (this.timer === null) {
      this.schedule(this.options.flushDelayMs);
      if (this.state.phase === "idle") this.setState({ phase: "scheduled" });
    }
  }

  /** Gửi ngay (ví dụ khi có sự kiện `online` hoặc trang bị ẩn). */
  flushNow(): Promise<void> {
    if (this.disposed || this.state.phase === "stopped") return Promise.resolve();
    if (this.inFlight) {
      this.rerun = true;
      return this.inFlight;
    }
    this.clearTimer();
    this.inFlight = this.run().finally(() => {
      this.inFlight = null;
      if (this.rerun && !this.disposed) {
        this.rerun = false;
        // Có change mới trong lúc gửi: gửi tiếp ngay, trừ khi đang chờ thử lại sau lỗi (giữ nhịp lùi dần).
        if (this.timer === null && this.state.phase !== "stopped") this.schedule(0);
      }
    });
    return this.inFlight;
  }

  /** Mạng có lại: bỏ thời gian chờ lùi dần và gửi ngay. */
  handleOnline(): void {
    this.failures = 0;
    void this.flushNow();
  }

  handleOffline(): void {
    if (this.state.phase !== "stopped") this.setState({ phase: "offline" });
  }

  /**
   * Trang sắp đóng/tải lại: gửi best-effort bằng keepalive. Không cập nhật hàng chờ dựa trên giả định
   * request thành công; nếu trang còn sống tới lúc có ACK thì ACK được áp như bình thường.
   */
  flushOnPageHide(): void {
    if (this.disposed || this.state.phase === "stopped" || this.pendingCache.size === 0) return;
    if (!this.options.isOnline()) return;
    const changes: AnswerChange[] = [];
    let bytes = 64;
    for (const record of [...this.pendingCache.values()].sort((a, b) => a.clientSeq - b.clientSeq)) {
      const change = toChange(record);
      const size = new Blob([JSON.stringify(change)]).size + 1;
      if (bytes + size > this.options.keepaliveMaxBytes) continue;
      bytes += size;
      changes.push(change);
    }
    if (changes.length === 0) return;
    const operationKey = this.keyFor(changes);
    this.options.transport.sync(this.options.scope.attemptId, { operationKey, changes }, { keepalive: true })
      .then((ack) => this.handleAck(ack))
      .catch(() => {
        // Trang thường đã đóng; nếu chưa, lượt đồng bộ thường sẽ gửi lại cùng change với cùng key.
        this.retry = { key: operationKey, signature: signatureOf(changes) };
      });
  }

  /** Gắn listener của trình duyệt; trả hàm gỡ. */
  attach(target: Window = window): () => void {
    const online = () => this.handleOnline();
    const offline = () => this.handleOffline();
    const pagehide = () => this.flushOnPageHide();
    const visibility = () => {
      if (target.document.visibilityState === "hidden") void this.flushNow();
    };
    target.addEventListener("online", online);
    target.addEventListener("offline", offline);
    target.addEventListener("pagehide", pagehide);
    target.document.addEventListener("visibilitychange", visibility);
    return () => {
      target.removeEventListener("online", online);
      target.removeEventListener("offline", offline);
      target.removeEventListener("pagehide", pagehide);
      target.document.removeEventListener("visibilitychange", visibility);
    };
  }

  dispose(): void {
    this.disposed = true;
    this.clearTimer();
  }

  private async run(): Promise<void> {
    const { store, scope, transport, maxBatchSize } = this.options;
    const pending = await this.refreshPending();
    if (pending.length === 0) {
      this.failures = 0;
      this.setState({ phase: "idle" });
      return;
    }
    if (!this.options.isOnline()) {
      this.setState({ phase: "offline" });
      this.scheduleRetry();
      return;
    }

    const changes = pending.slice(0, maxBatchSize).map(toChange);
    const operationKey = this.keyFor(changes);
    this.setState({ phase: "syncing" });
    try {
      const ack = await transport.sync(scope.attemptId, { operationKey, changes });
      if (this.disposed) return;
      this.retry = null;
      this.failures = 0;
      const result = await store.applyOutcomes(scope, ack.outcomes);
      this.options.onAck?.(ack, result);
      const remaining = await this.refreshPending();
      this.setState({ phase: remaining.length ? "scheduled" : "idle", lastSyncedAt: Date.now(), lastError: null });
      // Phần còn lại vượt quá một batch: gửi tiếp ngay. Change mới phát sinh trong lúc gửi do `rerun` lo.
      if (pending.length > maxBatchSize) this.schedule(0);
    } catch (error) {
      if (this.disposed) return;
      const kind = failureKindOf(error);
      const message = error instanceof Error ? error.message : String(error);
      if (kind === "network" || kind === "retryable") {
        // Chưa biết server đã ghi hay chưa: giữ operationKey cho lần thử lại cùng batch.
        this.retry = { key: operationKey, signature: signatureOf(changes) };
        this.setState({ phase: kind === "network" ? "offline" : "retrying", lastError: message });
        this.scheduleRetry();
      } else {
        this.retry = null;
        this.setState({ phase: "stopped", stopReason: kind, lastError: message });
      }
    }
  }

  private handleAck(ack: SyncAck): void {
    void this.options.store.applyOutcomes(this.options.scope, ack.outcomes).then(async (result) => {
      this.options.onAck?.(ack, result);
      await this.refreshPending();
    });
  }

  private keyFor(changes: readonly AnswerChange[]): string {
    const signature = signatureOf(changes);
    return this.retry?.signature === signature ? this.retry.key : crypto.randomUUID();
  }

  private async refreshPending(): Promise<LocalDraftRecord[]> {
    const pending = await this.options.store.listPending(this.options.scope);
    this.pendingCache = new Map(pending.map((record) => [record.key, record]));
    this.setState({ pending: pending.length });
    return pending;
  }

  private scheduleRetry(): void {
    const delays = this.options.retryDelaysMs;
    const delay = delays[Math.min(this.failures, delays.length - 1)];
    this.failures += 1;
    this.schedule(delay);
  }

  private schedule(ms: number): void {
    this.clearTimer();
    this.timer = this.options.scheduler.setTimeout(() => {
      this.timer = null;
      void this.flushNow();
    }, ms);
  }

  private clearTimer(): void {
    if (this.timer !== null) this.options.scheduler.clearTimeout(this.timer);
    this.timer = null;
  }

  private setState(patch: Partial<SyncState>): void {
    const next = { ...this.state, ...patch };
    if (Object.keys(patch).every((key) => next[key as keyof SyncState] === this.state[key as keyof SyncState])) return;
    this.state = next;
    this.options.onState?.(next);
  }
}
