// Nối DraftStore + ElapsedClock + SyncQueue vào phòng thi (spike T-023, hoàn thiện ở T-028).
// T-028 bổ sung: anchor ban đầu từ API-28, gộp câu trả lời của server khi khôi phục (NFR-REL-03),
// áp bản canonical từ thiết bị khác vào giao diện, lấy change đang chờ để nộp bài (API-30),
// báo trạng thái chặn (401 / bài đã đóng) và xin trình duyệt giữ dữ liệu lâu dài.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ElapsedClock } from "./elapsedClock.ts";
import { openDraftStore, type DraftAnswer, type DraftScope, type DraftStore, type LocalDraftRecord } from "./localDraftStore.ts";
import { SyncQueue, toChange, type SyncState } from "./syncQueue.ts";
import { failureKindOf, type SyncTransport } from "./syncTransport.ts";
import type { AnswerChange } from "./syncTypes.ts";

/** Lý do không thể tiếp tục đồng bộ: hết phiên đăng nhập (401) hoặc bài đã đóng trên server. */
export type AutosaveBlock = "auth" | "closed" | null;

export interface RemoteAnswers {
  /** Tăng mỗi lần có bản canonical mới cần áp vào giao diện. */
  version: number;
  answers: ReadonlyMap<string, DraftAnswer>;
}

export interface AutosaveController {
  /** `loading` cho tới khi đã đọc xong bản nháp trên máy. */
  status: "loading" | "ready";
  /** Câu trả lời khởi tạo phòng thi (theo questionId): bản nháp trên máy gộp với bản của server. */
  restored: ReadonlyMap<string, DraftAnswer>;
  /** Bản canonical của server khác bản đang hiển thị (thiết bị khác ghi mới hơn). */
  remote: RemoteAnswers;
  /** Chưa có anchor đáng tin (ví dụ tải lại trang khi đang offline) hoặc đã hết giờ: phải khóa chỉnh sửa. */
  locked: boolean;
  /** Đang offline theo trình duyệt hoặc theo lần gửi gần nhất. */
  offline: boolean;
  blocked: AutosaveBlock;
  sync: SyncState;
  storageMode: DraftStore["mode"] | null;
  /** Thời gian ghi xuống máy của lần lưu gần nhất (ms), để kiểm chứng NFR-REL-01. */
  lastWriteMs: number | null;
  /** Lần ghi gần nhất xuống thiết bị bị lỗi (ví dụ hết dung lượng). */
  localWriteError: boolean;
  /** Số change bị server từ chối (cần báo cho học sinh). */
  rejected: number;
  save(questionId: string, answer: DraftAnswer): void;
  /** Ghi ngay các lần ghi bài luận đang hẹn và chờ mọi lần ghi xuống máy xong. */
  flushWrites(): Promise<void>;
  /** Các change chưa được server xác nhận, để gửi kèm API-30 khi nộp bài. */
  pendingChanges(): Promise<AnswerChange[]>;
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
  /**
   * Anchor vừa nhận từ API-28 cùng thời điểm nhận (`performance.now()`). Có thì không cần gọi `resume()` lúc mở.
   * `anchorToken = null` nghĩa là đã hết giờ sửa bài.
   */
  initialAnchor?: { anchorToken: string | null; receivedAt: number };
  /** Câu trả lời đã commit trên server (API-28 `answers`), đổi sang DraftAnswer. */
  serverAnswers?: ReadonlyMap<string, DraftAnswer>;
  /** Server trả bản canonical khác bản trên máy (ví dụ thiết bị khác ghi mới hơn). */
  onRemoteChange?: (records: LocalDraftRecord[]) => void;
}

const initialSync: SyncState = { phase: "idle", pending: 0, lastSyncedAt: null, lastError: null, stopReason: null };
const emptyRemote: RemoteAnswers = { version: 0, answers: new Map() };

interface Runtime {
  store: DraftStore;
  clock: ElapsedClock;
  queue: SyncQueue;
  scope: DraftScope;
}

/**
 * Câu trả lời khởi tạo khi mở lại bài (FR-TAKE-07, NFR-REL-03).
 * Server là nơi so "bản cập nhật sau cùng" theo giờ server, nên:
 * - change trên máy CHƯA được xác nhận (`pending`) được hiển thị và sẽ được gửi; nếu server có bản mới hơn,
 *   ACK trả SUPERSEDED kèm canonical và giao diện được cập nhật;
 * - change đã xác nhận hoặc bị từ chối nhường cho bản đã commit trên server (có thể mới hơn, từ máy khác);
 * - câu chỉ có trên server (làm ở máy khác) vẫn được khôi phục.
 */
// AC: AC1-US-TAKE-06
export function mergeRestored(
  server: ReadonlyMap<string, DraftAnswer> | undefined,
  local: readonly LocalDraftRecord[],
): Map<string, DraftAnswer> {
  const merged = new Map(server ?? []);
  for (const row of local) {
    if (row.syncStatus === "pending" || !merged.has(row.questionId)) merged.set(row.questionId, row.answer);
  }
  return merged;
}

let persistRequested = false;

/** Xin trình duyệt không tự dọn IndexedDB (Safari xóa dữ liệu site sau 7 ngày không dùng). Best-effort. */
// AC: AC6-US-TAKE-05
function requestPersistentStorage() {
  if (persistRequested) return;
  persistRequested = true;
  try {
    void navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    // Trình duyệt không hỗ trợ: bỏ qua.
  }
}

export function useAutosave({
  scope, transport, writingSaveIntervalMs = 400, initialAnchor, serverAnswers, onRemoteChange,
}: UseAutosaveOptions): AutosaveController {
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [restored, setRestored] = useState<ReadonlyMap<string, DraftAnswer>>(() => new Map());
  const [remote, setRemote] = useState<RemoteAnswers>(emptyRemote);
  const [locked, setLocked] = useState(true);
  const [resumeBlock, setResumeBlock] = useState<AutosaveBlock>(null);
  const [sync, setSync] = useState<SyncState>(initialSync);
  const [browserOffline, setBrowserOffline] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);
  const [storageMode, setStorageMode] = useState<DraftStore["mode"] | null>(null);
  const [lastWriteMs, setLastWriteMs] = useState<number | null>(null);
  const [localWriteError, setLocalWriteError] = useState(false);
  const [rejected, setRejected] = useState(0);
  const runtime = useRef<Runtime | null>(null);
  const scheduledWrites = useRef(new Map<string, { timer: number; answer: DraftAnswer }>());
  const inFlightWrites = useRef(new Set<Promise<unknown>>());
  const remoteChange = useRef(onRemoteChange);
  remoteChange.current = onRemoteChange;
  // Chỉ dùng giá trị lúc mở bài; đổi sau đó không dựng lại runtime.
  const opening = useRef({ initialAnchor, serverAnswers });
  opening.current = { initialAnchor, serverAnswers };

  const scopeKey = scope ? `${scope.orgId}:${scope.userId}:${scope.attemptId}` : null;

  useEffect(() => {
    if (!scope) return;
    let cancelled = false;
    let detach: (() => void) | null = null;
    const pending = scheduledWrites.current;
    const clock = new ElapsedClock();
    let current: Runtime | null = null;
    const { initialAnchor: firstAnchor, serverAnswers: committed } = opening.current;

    async function anchor() {
      try {
        const result = await transport.resume(scope!.attemptId);
        if (cancelled) return;
        clock.setAnchor(result.anchorToken);
        setLocked(!clock.hasAnchor);
        setResumeBlock(null);
        await current?.queue.flushNow();
      } catch (error) {
        if (cancelled) return;
        // Offline: giữ khóa, thử lại khi có sự kiện `online`. 401 / bài đã đóng: báo cho phòng thi.
        const kind = failureKindOf(error);
        if (kind === "auth" || kind === "closed") setResumeBlock(kind);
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
      if (store.mode === "indexeddb") requestPersistentStorage();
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
          // Câu đang có lần ghi bài luận chờ: bản trên máy mới hơn canonical, không ghi đè giao diện.
          const replaced = result.replaced.filter((record) => !scheduledWrites.current.has(record.questionId));
          if (replaced.length) {
            setRemote((previous) => ({
              version: previous.version + 1,
              answers: new Map(replaced.map((record) => [record.questionId, record.answer])),
            }));
            remoteChange.current?.(replaced);
          }
        },
      });
      current = { store, clock, queue, scope };
      runtime.current = current;
      const rows = await store.loadAttempt(scope);
      if (cancelled) return;
      setStorageMode(store.mode);
      setRestored(mergeRestored(committed, rows));
      if (firstAnchor) {
        clock.setAnchor(firstAnchor.anchorToken, firstAnchor.receivedAt);
        setLocked(!clock.hasAnchor);
      }
      setStatus("ready");
      detach = queue.attach(window);
      window.addEventListener("online", onOnline);
      window.addEventListener("offline", onOffline);
      await queue.resume();
      if (!firstAnchor) await anchor();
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
      setResumeBlock(null);
      setRemote(emptyRemote);
    };
    // scopeKey đại diện cho scope; transport là đối tượng ổn định của trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, transport]);

  // AC: AC1-US-TAKE-05, AC2-US-TAKE-05, AC8-US-TAKE-05
  const write = useCallback((questionId: string, answer: DraftAnswer): Promise<void> => {
    const current = runtime.current;
    const stamp = current?.clock.stamp();
    if (!current || !stamp) return Promise.resolve();
    const started = performance.now();
    const task = current.store.saveChange(current.scope, questionId, answer, stamp).then((record) => {
      setLastWriteMs(Math.round(performance.now() - started));
      setLocalWriteError(false);
      current.queue.notifyChange(record);
    }).catch(() => {
      // Ghi thất bại (ví dụ hết dung lượng): báo trạng thái để UI hiện cảnh báo.
      setLocalWriteError(true);
      setSync((state) => ({ ...state, lastError: "Không lưu được trên máy" }));
    });
    inFlightWrites.current.add(task);
    void task.finally(() => inFlightWrites.current.delete(task));
    return task;
  }, []);

  const save = useCallback((questionId: string, answer: DraftAnswer) => {
    const pending = scheduledWrites.current;
    const previous = pending.get(questionId);
    if (answer.kind !== "writing") {
      if (previous) window.clearTimeout(previous.timer);
      pending.delete(questionId);
      void write(questionId, answer);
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
        void write(questionId, entry.answer);
      }, writingSaveIntervalMs),
    };
    pending.set(questionId, entry);
  }, [write, writingSaveIntervalMs]);

  const flushScheduled = useCallback(() => {
    for (const [questionId, { timer, answer }] of scheduledWrites.current) {
      window.clearTimeout(timer);
      void write(questionId, answer);
    }
    scheduledWrites.current.clear();
  }, [write]);

  // Rời trang khi bài luận còn lần ghi đang hẹn: ghi ngay (best-effort). IndexedDB có thể không kịp commit khi trang đóng,
  // nên rủi ro còn lại tối đa là một khoảng writingSaveIntervalMs (ghi trong ADR).
  useEffect(() => {
    window.addEventListener("pagehide", flushScheduled);
    return () => window.removeEventListener("pagehide", flushScheduled);
  }, [flushScheduled]);

  const flushWrites = useCallback(async () => {
    flushScheduled();
    await Promise.all([...inFlightWrites.current]);
  }, [flushScheduled]);

  const pendingChanges = useCallback(async () => {
    await flushWrites();
    const current = runtime.current;
    if (!current) return [];
    return (await current.store.listPending(current.scope)).map(toChange);
  }, [flushWrites]);

  // AC: AC5-US-TAKE-07
  const clear = useCallback(async () => {
    for (const { timer } of scheduledWrites.current.values()) window.clearTimeout(timer);
    scheduledWrites.current.clear();
    const current = runtime.current;
    if (!current) return;
    current.queue.dispose();
    await current.store.clearAttempt(current.scope);
  }, []);

  const blocked: AutosaveBlock = sync.phase === "stopped" && (sync.stopReason === "auth" || sync.stopReason === "closed")
    ? sync.stopReason
    : resumeBlock;

  return useMemo(() => ({
    status,
    restored,
    remote,
    locked: status !== "ready" || locked || blocked !== null,
    offline: browserOffline || sync.phase === "offline",
    blocked,
    sync,
    storageMode,
    lastWriteMs,
    localWriteError,
    rejected,
    save,
    flushWrites,
    pendingChanges,
    clear,
  }), [status, restored, remote, locked, blocked, browserOffline, sync, storageMode, lastWriteMs, localWriteError, rejected,
    save, flushWrites, pendingChanges, clear]);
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
