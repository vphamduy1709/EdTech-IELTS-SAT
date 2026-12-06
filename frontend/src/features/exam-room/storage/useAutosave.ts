// Spike T-023: nối DraftStore + ElapsedClock + SyncQueue vào phòng thi.
// Sprint 2 (T-028) thay MockSyncTransport bằng transport gọi API-28/29/31 thật; hook giữ nguyên.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ElapsedClock } from "./elapsedClock.ts";
import { openDraftStore, type DraftAnswer, type DraftScope, type DraftStore, type LocalDraftRecord } from "./localDraftStore.ts";
import { SyncQueue, type SyncState } from "./syncQueue.ts";
import type { SyncTransport } from "./syncTransport.ts";

export interface AutosaveController {
  /** `loading` cho tới khi đã đọc xong bản nháp trên máy. */
  status: "loading" | "ready";
  /** Bản nháp khôi phục được khi mở trang (theo questionId). */
  restored: ReadonlyMap<string, DraftAnswer>;
  /** Chưa có anchor đáng tin (ví dụ tải lại trang khi đang offline): phải khóa chỉnh sửa. */
  locked: boolean;
  /** Đang offline theo trình duyệt hoặc theo lần gửi gần nhất. */
  offline: boolean;
  sync: SyncState;
  storageMode: DraftStore["mode"] | null;
  /** Thời gian ghi xuống máy của lần lưu gần nhất (ms), để kiểm chứng NFR-REL-01. */
  lastWriteMs: number | null;
  /** Lần ghi gần nhất xuống thiết bị bị lỗi (ví dụ hết dung lượng). */
  localWriteError: boolean;
  /** Số change bị server từ chối (cần báo cho học sinh). */
  rejected: number;
  save(questionId: string, answer: DraftAnswer): void;
  /** Xóa bản nháp của bài này trên máy (sau khi nộp bài / bài đã đóng). */
  clear(): Promise<void>;
}

export interface UseAutosaveOptions {
  scope: DraftScope | null;
  transport: SyncTransport;
  /**
   * Gõ bài luận: ghi tối đa một lần mỗi khoảng này (vẫn <= 1 giây) với nội dung mới nhất.
   * Cố ý KHÔNG dùng debounce "đợi ngừng gõ": gõ liên tục sẽ không có lần ghi nào và mất cả bài nếu trang
   * bị đóng đột ngột (đã tái hiện trên Chrome khi làm spike). Câu chọn đáp án ghi ngay.
   */
  writingSaveIntervalMs?: number;
  /** Server trả bản canonical khác bản trên máy (ví dụ thiết bị khác ghi mới hơn). */
  onRemoteChange?: (records: LocalDraftRecord[]) => void;
}

const initialSync: SyncState = { phase: "idle", pending: 0, lastSyncedAt: null, lastError: null, stopReason: null };

interface Runtime {
  store: DraftStore;
  clock: ElapsedClock;
  queue: SyncQueue;
  scope: DraftScope;
}

export function useAutosave({ scope, transport, writingSaveIntervalMs = 400, onRemoteChange }: UseAutosaveOptions): AutosaveController {
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [restored, setRestored] = useState<ReadonlyMap<string, DraftAnswer>>(() => new Map());
  const [locked, setLocked] = useState(true);
  const [sync, setSync] = useState<SyncState>(initialSync);
  const [browserOffline, setBrowserOffline] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);
  const [storageMode, setStorageMode] = useState<DraftStore["mode"] | null>(null);
  const [lastWriteMs, setLastWriteMs] = useState<number | null>(null);
  const [localWriteError, setLocalWriteError] = useState(false);
  const [rejected, setRejected] = useState(0);
  const runtime = useRef<Runtime | null>(null);
  const scheduledWrites = useRef(new Map<string, { timer: number; answer: DraftAnswer }>());
  const remoteChange = useRef(onRemoteChange);
  remoteChange.current = onRemoteChange;

  const scopeKey = scope ? `${scope.orgId}:${scope.userId}:${scope.attemptId}` : null;

  useEffect(() => {
    if (!scope) return;
    let cancelled = false;
    let detach: (() => void) | null = null;
    const pending = scheduledWrites.current;
    const clock = new ElapsedClock();
    let current: Runtime | null = null;

    async function anchor() {
      try {
        const result = await transport.resume(scope!.attemptId);
        if (cancelled) return;
        clock.setAnchor(result.anchorToken);
        setLocked(!clock.hasAnchor);
        await current?.queue.flushNow();
      } catch {
        // Không lấy được anchor (offline): giữ khóa, thử lại khi có sự kiện `online`.
      }
    }

    function onOnline() {
      setBrowserOffline(false);
      if (!clock.hasAnchor) void anchor();
    }
    function onOffline() {
      setBrowserOffline(true);
    }

    void (async () => {
      const store = await openDraftStore();
      if (cancelled) {
        store.close();
        return;
      }
      const queue = new SyncQueue({
        store,
        scope,
        transport,
        onState: (state) => !cancelled && setSync(state),
        onAck: (ack, result) => {
          if (cancelled) return;
          // Mỗi ACK mang anchor mới khi còn được sửa; `null` nghĩa là đã hết giờ.
          clock.setAnchor(ack.anchorToken);
          setLocked(!clock.hasAnchor);
          if (result.rejected.length) setRejected((count) => count + result.rejected.length);
          if (result.replaced.length) remoteChange.current?.(result.replaced);
        },
      });
      current = { store, clock, queue, scope };
      runtime.current = current;
      const rows = await store.loadAttempt(scope);
      if (cancelled) return;
      setStorageMode(store.mode);
      setRestored(new Map(rows.map((row) => [row.questionId, row.answer])));
      setStatus("ready");
      detach = queue.attach(window);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);
      await queue.resume();
      await anchor();
    })();

    return () => {
      cancelled = true;
      for (const { timer } of pending.values()) window.clearTimeout(timer);
      pending.clear();
      detach?.();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      current?.queue.dispose();
      current?.store.close();
      if (runtime.current === current) runtime.current = null;
      setStatus("loading");
      setLocked(true);
      setLocalWriteError(false);
    };
    // scopeKey đại diện cho scope; transport là đối tượng ổn định của trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, transport]);

  const write = useCallback((questionId: string, answer: DraftAnswer) => {
    const current = runtime.current;
    const stamp = current?.clock.stamp();
    if (!current || !stamp) return;
    const started = performance.now();
    current.store.saveChange(current.scope, questionId, answer, stamp).then((record) => {
      setLastWriteMs(Math.round(performance.now() - started));
      setLocalWriteError(false);
      current.queue.notifyChange(record);
    }).catch(() => {
      // Ghi thất bại (ví dụ hết dung lượng): báo trạng thái để UI hiện cảnh báo.
      setLocalWriteError(true);
      setSync((state) => ({ ...state, lastError: "Không lưu được trên máy" }));
    });
  }, []);

  const save = useCallback((questionId: string, answer: DraftAnswer) => {
    const pending = scheduledWrites.current;
    const previous = pending.get(questionId);
    if (answer.kind !== "writing") {
      if (previous) window.clearTimeout(previous.timer);
      pending.delete(questionId);
      write(questionId, answer);
      return;
    }
    // Đã có lần ghi đang hẹn: chỉ cập nhật nội dung, không dời hạn (throttle có trailing).
    if (previous) {
      previous.answer = answer;
      return;
    }
    const entry = {
      answer,
      timer: window.setTimeout(() => {
        pending.delete(questionId);
        write(questionId, entry.answer);
      }, writingSaveIntervalMs),
    };
    pending.set(questionId, entry);
  }, [write, writingSaveIntervalMs]);

  // Rời trang khi bài luận còn lần ghi đang hẹn: ghi ngay (best-effort). IndexedDB có thể không kịp commit khi trang đóng,
  // nên rủi ro còn lại tối đa là một khoảng writingSaveIntervalMs (ghi trong ADR).
  useEffect(() => {
    function flushScheduledWrites() {
      for (const [questionId, { timer, answer }] of scheduledWrites.current) {
        window.clearTimeout(timer);
        write(questionId, answer);
      }
      scheduledWrites.current.clear();
    }
    window.addEventListener("pagehide", flushScheduledWrites);
    return () => window.removeEventListener("pagehide", flushScheduledWrites);
  }, [write]);

  const clear = useCallback(async () => {
    for (const { timer } of scheduledWrites.current.values()) window.clearTimeout(timer);
    scheduledWrites.current.clear();
    const current = runtime.current;
    if (!current) return;
    current.queue.dispose();
    await current.store.clearAttempt(current.scope);
  }, []);

  return useMemo(() => ({
    status,
    restored,
    locked: status !== "ready" || locked,
    offline: browserOffline || sync.phase === "offline",
    sync,
    storageMode,
    lastWriteMs,
    localWriteError,
    rejected,
    save,
    clear,
  }), [status, restored, locked, browserOffline, sync, storageMode, lastWriteMs, localWriteError, rejected, save, clear]);
}

export type SaveIndicator = { label: string; tone: "ok" | "warning" };

/** Chữ trạng thái lưu trên thanh trên cùng, theo thiết kế phòng thi đã chốt (T-013). */
export function saveIndicatorOf(autosave: AutosaveController): SaveIndicator {
  if (autosave.localWriteError) return { label: "Chưa lưu được trên máy", tone: "warning" };
  if (autosave.storageMode === "memory") return { label: "Lưu tạm trong phiên", tone: "warning" };
  if (autosave.offline) return { label: "Lưu trên máy", tone: "warning" };
  if (autosave.sync.phase === "stopped" || autosave.rejected > 0) return { label: "Chưa đồng bộ được", tone: "warning" };
  if (autosave.sync.pending > 0) return { label: "Đang lưu…", tone: "ok" };
  return { label: "Đã lưu", tone: "ok" };
}
