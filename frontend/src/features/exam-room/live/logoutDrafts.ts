// Đăng xuất khi còn bản nháp bài làm trên máy (T-028, ADR T-023 §5 / D10, API contract §7.2):
// 1) cố đồng bộ các change đang chờ lên server; 2) nếu vẫn còn change chưa đồng bộ thì giao diện cảnh báo;
// 3) xóa mọi bản nháp của người dùng khỏi máy để người dùng sau trên cùng trình duyệt không thấy được.
import { attemptIdOf, openDraftStore, type DraftOwner, type DraftStore } from "../storage/localDraftStore.ts";
import { toChange } from "../storage/syncQueue.ts";
import { failureKindOf, type SyncTransport } from "../storage/syncTransport.ts";
import { HttpSyncTransport } from "./httpSyncTransport.ts";

const BATCH = 100;

interface Deps {
  transport?: SyncTransport;
  openStore?: () => Promise<DraftStore>;
}

/** Đồng bộ các change đang chờ của người dùng; trả số change vẫn chưa lên được server (bài còn mở). */
// AC: AC4-US-AUTH-02
export async function flushUserDrafts(owner: DraftOwner, { transport = new HttpSyncTransport(), openStore = openDraftStore }: Deps = {}): Promise<number> {
  const store = await openStore();
  try {
    const pending = (await store.listUserDrafts(owner)).filter((row) => row.syncStatus === "pending");
    const byAttempt = new Map<string, typeof pending>();
    for (const row of pending) {
      const attemptId = attemptIdOf(row, owner);
      byAttempt.set(attemptId, [...(byAttempt.get(attemptId) ?? []), row]);
    }
    // Đang offline: không chờ request hết thời gian, báo ngay số change chưa đồng bộ.
    if (typeof navigator !== "undefined" && navigator.onLine === false) return pending.length;
    let unsynced = 0;
    for (const [attemptId, rows] of byAttempt) {
      const scope = { ...owner, attemptId };
      for (let start = 0; start < rows.length; start += BATCH) {
        const batch = rows.slice(start, start + BATCH);
        try {
          const ack = await transport.sync(attemptId, { operationKey: crypto.randomUUID(), changes: batch.map(toChange) });
          await store.applyOutcomes(scope, ack.outcomes);
        } catch (error) {
          // Bài đã đóng: change không còn được tính dù giữ lại, nên không cần cảnh báo.
          if (failureKindOf(error) === "closed") break;
          unsynced += rows.length - start;
          break;
        }
      }
    }
    return unsynced;
  } finally {
    store.close();
  }
}

// AC: AC4-US-AUTH-02
export async function clearUserDrafts(owner: DraftOwner, openStore: () => Promise<DraftStore> = openDraftStore): Promise<void> {
  const store = await openStore();
  try {
    await store.clearUser(owner);
  } finally {
    store.close();
  }
}
