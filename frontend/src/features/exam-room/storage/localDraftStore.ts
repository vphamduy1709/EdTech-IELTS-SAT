// Spike T-023: lưu bản nháp bài làm trên thiết bị (IndexedDB) trước khi đồng bộ lên server.
// Quyết định thiết kế và lý do: specs/005-exam-room-ui/spike-autosave-adr.md.
//
// - Mỗi câu một bản ghi, key cô lập `${orgId}:${userId}:${attemptId}:${questionId}` (overall-design §3.1).
// - Bản ghi giữ change MỚI NHẤT của câu (nguyên dòng, đúng API-29) cùng clientId/clientSeq/anchorToken/elapsedMs.
//   Vì server áp dụng LWW theo nguyên dòng, hàng đợi chỉ cần change mới nhất của mỗi câu.
// - `clientSeq` được cấp trong CÙNG transaction ghi bản nháp nên tăng nghiêm ngặt kể cả khi mở nhiều tab.
// - ACK chỉ đánh dấu "synced" nếu đúng (clientId, clientSeq) đang lưu: ACK đến muộn không xóa change mới hơn.
import type { ElapsedStamp } from "./elapsedClock.ts";
import type { AnswerSnapshot, ChangeOutcome, ChangeRejectCode } from "./syncTypes.ts";

export interface DraftScope {
  orgId: string;
  userId: string;
  attemptId: string;
}

export type DraftAnswer =
  | { kind: "reading"; value: string | null; markedForReview: boolean }
  | { kind: "writing"; essay: string };

export type DraftSyncStatus = "pending" | "synced" | "rejected";

/** LocalDraftRecord (spec.md, Key Entities). `savedAt` chỉ để hiển thị, không bao giờ gửi lên server. */
export interface LocalDraftRecord {
  key: string;
  attemptKey: string;
  questionId: string;
  answer: DraftAnswer;
  clientId: string;
  clientSeq: number;
  anchorToken: string;
  elapsedMs: number;
  syncStatus: DraftSyncStatus;
  rejectCode: ChangeRejectCode | null;
  savedAt: number;
}

export interface OutcomeResult {
  /** Số change vừa được server xác nhận (APPLIED/DUPLICATE/SUPERSEDED). */
  synced: number;
  /** Bản ghi mà đáp án trên máy đã bị thay bằng bản canonical của server (SUPERSEDED/REJECTED). */
  replaced: LocalDraftRecord[];
  /** Change bị server từ chối: UI phải báo cho học sinh. */
  rejected: LocalDraftRecord[];
}

export interface DraftStore {
  readonly clientId: string;
  readonly mode: "indexeddb" | "memory";
  saveChange(scope: DraftScope, questionId: string, answer: DraftAnswer, stamp: ElapsedStamp): Promise<LocalDraftRecord>;
  loadAttempt(scope: DraftScope): Promise<LocalDraftRecord[]>;
  listPending(scope: DraftScope): Promise<LocalDraftRecord[]>;
  applyOutcomes(scope: DraftScope, outcomes: readonly ChangeOutcome[]): Promise<OutcomeResult>;
  clearAttempt(scope: DraftScope): Promise<void>;
  /** Mọi bản nháp của một người dùng trên máy này (mọi Attempt), dùng khi đăng xuất. */
  listUserDrafts(owner: DraftOwner): Promise<LocalDraftRecord[]>;
  clearUser(owner: DraftOwner): Promise<void>;
  close(): void;
}

export type DraftOwner = Pick<DraftScope, "orgId" | "userId">;

export const attemptKeyOf = ({ orgId, userId, attemptId }: DraftScope) => `${orgId}:${userId}:${attemptId}`;
export const draftKeyOf = (scope: DraftScope, questionId: string) => `${attemptKeyOf(scope)}:${questionId}`;
const ownerPrefixOf = ({ orgId, userId }: DraftOwner) => `${orgId}:${userId}:`;
/** attemptId của một bản ghi (key = orgId:userId:attemptId:questionId). */
export const attemptIdOf = (record: LocalDraftRecord, owner: DraftOwner) =>
  record.attemptKey.slice(ownerPrefixOf(owner).length);

function buildRecord(
  scope: DraftScope, questionId: string, answer: DraftAnswer, stamp: ElapsedStamp, clientId: string, clientSeq: number,
): LocalDraftRecord {
  return {
    key: draftKeyOf(scope, questionId),
    attemptKey: attemptKeyOf(scope),
    questionId,
    answer,
    clientId,
    clientSeq,
    anchorToken: stamp.anchorToken,
    elapsedMs: stamp.elapsedMs,
    syncStatus: "pending",
    rejectCode: null,
    savedAt: Date.now(),
  };
}

function answerFromCanonical(kind: DraftAnswer["kind"], canonical: AnswerSnapshot): DraftAnswer {
  return kind === "writing"
    ? { kind, essay: canonical.value ?? "" }
    : { kind, value: canonical.value, markedForReview: canonical.markedForReview };
}

function sameAnswer(a: DraftAnswer, b: DraftAnswer): boolean {
  if (a.kind === "writing") return b.kind === "writing" && a.essay === b.essay;
  return b.kind === "reading" && a.value === b.value && a.markedForReview === b.markedForReview;
}

/**
 * Áp một ChangeOutcome vào bản ghi đang lưu trên máy (hàm thuần, dùng chung cho mọi backend).
 * Trả `null` khi không cần đổi gì.
 */
// AC: AC3-US-TAKE-05, AC4-US-TAKE-06
export function reduceOutcome(record: LocalDraftRecord | undefined, outcome: ChangeOutcome): {
  next: LocalDraftRecord;
  effect: "synced" | "replaced" | "rejected";
} | null {
  if (!record) return null;
  // Trên máy đã có change mới hơn (hoặc của client khác) cho câu này: giữ nguyên, nó sẽ được gửi ở lượt sau.
  if (record.clientId !== outcome.clientId || record.clientSeq !== outcome.clientSeq) return null;
  if (record.syncStatus !== "pending") return null;

  const canonical = outcome.canonical ? answerFromCanonical(record.answer.kind, outcome.canonical) : null;
  if (outcome.status === "REJECTED") {
    return {
      next: { ...record, answer: canonical ?? record.answer, syncStatus: "rejected", rejectCode: outcome.code },
      effect: "rejected",
    };
  }
  const replaced = canonical !== null && !sameAnswer(canonical, record.answer);
  return {
    next: { ...record, answer: replaced ? canonical : record.answer, syncStatus: "synced", rejectCode: outcome.code },
    effect: replaced ? "replaced" : "synced",
  };
}

function collect(result: OutcomeResult, reduced: NonNullable<ReturnType<typeof reduceOutcome>>) {
  if (reduced.effect === "rejected") result.rejected.push(reduced.next);
  else {
    result.synced += 1;
    if (reduced.effect === "replaced") result.replaced.push(reduced.next);
  }
}

const bySeq = (a: LocalDraftRecord, b: LocalDraftRecord) => a.clientSeq - b.clientSeq;

// ---------------------------------------------------------------------------------------------
// IndexedDB
// ---------------------------------------------------------------------------------------------

export const DEFAULT_DB_NAME = "edtech-exam-room";
const DB_VERSION = 1;
const DRAFTS = "drafts";
const META = "meta";

interface MetaRow {
  name: string;
  value: string | number;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException("Transaction aborted", "AbortError"));
  });
}

function openDatabase(factory: IDBFactory, name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(name, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DRAFTS)) {
        db.createObjectStore(DRAFTS, { keyPath: "key" }).createIndex("byAttempt", "attemptKey");
      }
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "name" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new DOMException("IndexedDB upgrade blocked by another tab", "InvalidStateError"));
  });
}

export class IndexedDbDraftStore implements DraftStore {
  readonly mode = "indexeddb" as const;
  private readonly db: IDBDatabase;
  readonly clientId: string;

  private constructor(db: IDBDatabase, clientId: string) {
    this.db = db;
    this.clientId = clientId;
  }

  static async open(options: { factory?: IDBFactory; dbName?: string } = {}): Promise<IndexedDbDraftStore> {
    const factory = options.factory ?? globalThis.indexedDB;
    if (!factory) throw new Error("IndexedDB is not available");
    const db = await openDatabase(factory, options.dbName ?? DEFAULT_DB_NAME);
    // Tab khác nâng version DB: đóng kết nối để không chặn nó.
    db.onversionchange = () => db.close();

    const tx = db.transaction(META, "readwrite");
    const meta = tx.objectStore(META);
    let clientId!: string;
    const getRequest = meta.get("clientId") as IDBRequest<MetaRow | undefined>;
    getRequest.onsuccess = () => {
      const existing = getRequest.result;
      if (typeof existing?.value === "string") {
        clientId = existing.value;
        return;
      }
      clientId = crypto.randomUUID();
      meta.put({ name: "clientId", value: clientId } satisfies MetaRow);
    };
    await transactionDone(tx);
    return new IndexedDbDraftStore(db, clientId);
  }

  async saveChange(scope: DraftScope, questionId: string, answer: DraftAnswer, stamp: ElapsedStamp): Promise<LocalDraftRecord> {
    const tx = this.db.transaction([DRAFTS, META], "readwrite");
    const meta = tx.objectStore(META);
    const seqName = `seq:${this.clientId}`;
    let record!: LocalDraftRecord;
    const seqRequest = meta.get(seqName) as IDBRequest<MetaRow | undefined>;
    seqRequest.onsuccess = () => {
      // Đọc + ghi seq trong cùng transaction readwrite: IndexedDB xếp hàng các transaction chồng phạm vi,
      // nên hai tab không thể cấp trùng clientSeq.
      const clientSeq = Number(seqRequest.result?.value ?? 0) + 1;
      meta.put({ name: seqName, value: clientSeq } satisfies MetaRow);
      record = buildRecord(scope, questionId, answer, stamp, this.clientId, clientSeq);
      tx.objectStore(DRAFTS).put(record);
    };
    await transactionDone(tx);
    return record;
  }

  async loadAttempt(scope: DraftScope): Promise<LocalDraftRecord[]> {
    const tx = this.db.transaction(DRAFTS, "readonly");
    const index = tx.objectStore(DRAFTS).index("byAttempt");
    const rows = await requestToPromise(index.getAll(attemptKeyOf(scope)) as IDBRequest<LocalDraftRecord[]>);
    return rows.sort(bySeq);
  }

  async listPending(scope: DraftScope): Promise<LocalDraftRecord[]> {
    return (await this.loadAttempt(scope)).filter((row) => row.syncStatus === "pending");
  }

  async applyOutcomes(scope: DraftScope, outcomes: readonly ChangeOutcome[]): Promise<OutcomeResult> {
    const result: OutcomeResult = { synced: 0, replaced: [], rejected: [] };
    if (outcomes.length === 0) return result;
    const tx = this.db.transaction(DRAFTS, "readwrite");
    const store = tx.objectStore(DRAFTS);
    for (const outcome of outcomes) {
      const request = store.get(draftKeyOf(scope, outcome.questionId)) as IDBRequest<LocalDraftRecord | undefined>;
      request.onsuccess = () => {
        const reduced = reduceOutcome(request.result, outcome);
        if (!reduced) return;
        store.put(reduced.next);
        collect(result, reduced);
      };
    }
    await transactionDone(tx);
    return result;
  }

  async clearAttempt(scope: DraftScope): Promise<void> {
    const tx = this.db.transaction(DRAFTS, "readwrite");
    const store = tx.objectStore(DRAFTS);
    const keysRequest = store.index("byAttempt").getAllKeys(attemptKeyOf(scope));
    keysRequest.onsuccess = () => {
      for (const key of keysRequest.result) store.delete(key);
    };
    await transactionDone(tx);
  }

  async listUserDrafts(owner: DraftOwner): Promise<LocalDraftRecord[]> {
    const prefix = ownerPrefixOf(owner);
    const tx = this.db.transaction(DRAFTS, "readonly");
    // Số bản ghi trên một máy nhỏ (vài bài × vài chục câu): đọc hết rồi lọc theo tiền tố key là đủ.
    const rows = await requestToPromise(tx.objectStore(DRAFTS).getAll() as IDBRequest<LocalDraftRecord[]>);
    return rows.filter((row) => row.key.startsWith(prefix)).sort(bySeq);
  }

  async clearUser(owner: DraftOwner): Promise<void> {
    const prefix = ownerPrefixOf(owner);
    const tx = this.db.transaction(DRAFTS, "readwrite");
    const store = tx.objectStore(DRAFTS);
    const keysRequest = store.getAllKeys();
    keysRequest.onsuccess = () => {
      for (const key of keysRequest.result) if (String(key).startsWith(prefix)) store.delete(key);
    };
    await transactionDone(tx);
  }

  close(): void {
    this.db.close();
  }
}

// ---------------------------------------------------------------------------------------------
// Bộ nhớ (dự phòng khi trình duyệt chặn IndexedDB, ví dụ một số chế độ riêng tư). Mất khi tải lại trang.
// ---------------------------------------------------------------------------------------------

export class MemoryDraftStore implements DraftStore {
  readonly mode = "memory" as const;
  readonly clientId = crypto.randomUUID();
  private seq = 0;
  private readonly rows = new Map<string, LocalDraftRecord>();

  async saveChange(scope: DraftScope, questionId: string, answer: DraftAnswer, stamp: ElapsedStamp) {
    this.seq += 1;
    const record = buildRecord(scope, questionId, answer, stamp, this.clientId, this.seq);
    this.rows.set(record.key, record);
    return record;
  }

  async loadAttempt(scope: DraftScope) {
    const attemptKey = attemptKeyOf(scope);
    return [...this.rows.values()].filter((row) => row.attemptKey === attemptKey).sort(bySeq);
  }

  async listPending(scope: DraftScope) {
    return (await this.loadAttempt(scope)).filter((row) => row.syncStatus === "pending");
  }

  async applyOutcomes(scope: DraftScope, outcomes: readonly ChangeOutcome[]) {
    const result: OutcomeResult = { synced: 0, replaced: [], rejected: [] };
    for (const outcome of outcomes) {
      const reduced = reduceOutcome(this.rows.get(draftKeyOf(scope, outcome.questionId)), outcome);
      if (!reduced) continue;
      this.rows.set(reduced.next.key, reduced.next);
      collect(result, reduced);
    }
    return result;
  }

  async clearAttempt(scope: DraftScope) {
    const attemptKey = attemptKeyOf(scope);
    for (const [key, row] of this.rows) if (row.attemptKey === attemptKey) this.rows.delete(key);
  }

  async listUserDrafts(owner: DraftOwner) {
    const prefix = ownerPrefixOf(owner);
    return [...this.rows.values()].filter((row) => row.key.startsWith(prefix)).sort(bySeq);
  }

  async clearUser(owner: DraftOwner) {
    const prefix = ownerPrefixOf(owner);
    for (const key of [...this.rows.keys()]) if (key.startsWith(prefix)) this.rows.delete(key);
  }

  close(): void {}
}

/** Mở IndexedDB; nếu trình duyệt không cho dùng thì lùi về bộ nhớ để phòng thi không bị hỏng. */
export async function openDraftStore(options: { factory?: IDBFactory; dbName?: string } = {}): Promise<DraftStore> {
  try {
    return await IndexedDbDraftStore.open(options);
  } catch {
    return new MemoryDraftStore();
  }
}
