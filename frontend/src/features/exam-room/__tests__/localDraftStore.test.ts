import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import { ElapsedClock } from "../storage/elapsedClock.ts";
import {
  IndexedDbDraftStore, MemoryDraftStore, openDraftStore, reduceOutcome,
  type DraftAnswer, type DraftScope, type LocalDraftRecord,
} from "../storage/localDraftStore.ts";
import type { ChangeOutcome } from "../storage/syncTypes.ts";

const scope: DraftScope = { orgId: "org-1", userId: "student-1", attemptId: "attempt-1" };
const stamp = { anchorToken: "anchor-1", elapsedMs: 1500 };
const reading = (value: string | null, markedForReview = false): DraftAnswer => ({ kind: "reading", value, markedForReview });

function outcome(record: LocalDraftRecord, patch: Partial<ChangeOutcome> = {}): ChangeOutcome {
  const value = record.answer.kind === "writing" ? record.answer.essay : record.answer.value;
  return {
    clientId: record.clientId,
    clientSeq: record.clientSeq,
    questionId: record.questionId,
    status: "APPLIED",
    code: null,
    canonical: {
      questionId: record.questionId,
      value,
      markedForReview: record.answer.kind === "reading" && record.answer.markedForReview,
      clientTs: "2026-12-08T13:00:01.500Z",
      clientSeq: record.clientSeq,
      serverUpdatedAt: "2026-12-08T13:00:02Z",
    },
    ...patch,
  };
}

describe("localDraftStore (T-023 spike)", () => {
  it("[TC-019][AC1-US-TAKE-05][NFR-REL-01] writes five answers to IndexedDB within one second and restores them after a reload", async () => {
    const factory = new IDBFactory();
    const store = await IndexedDbDraftStore.open({ factory });
    const started = performance.now();
    await Promise.all([1, 2, 3, 4, 5].map((n) => store.saveChange(scope, `q-${n}`, reading(`answer-${n}`), stamp)));
    expect(performance.now() - started).toBeLessThan(1000);
    const clientId = store.clientId;
    store.close();

    // "Tải lại trang": mở kết nối mới trên cùng cơ sở dữ liệu.
    const reopened = await IndexedDbDraftStore.open({ factory });
    const rows = await reopened.loadAttempt(scope);
    expect(reopened.clientId).toBe(clientId);
    expect(rows.map((row) => row.questionId).sort()).toEqual(["q-1", "q-2", "q-3", "q-4", "q-5"]);
    expect(rows.every((row) => row.syncStatus === "pending" && row.anchorToken === "anchor-1" && row.elapsedMs === 1500)).toBe(true);
    reopened.close();
  });

  it("[FR-TAKE-06][NFR-REL-01] keeps one latest full-row change per question with a strictly increasing clientSeq", async () => {
    const store = await IndexedDbDraftStore.open({ factory: new IDBFactory() });
    await store.saveChange(scope, "q-1", reading("A"), stamp);
    await store.saveChange(scope, "q-1", reading("B", true), { anchorToken: "anchor-1", elapsedMs: 2500 });
    await store.saveChange(scope, "q-2", reading("C"), stamp);

    const rows = await store.loadAttempt(scope);
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.questionId === "q-1")).toMatchObject({ answer: reading("B", true), clientSeq: 2, elapsedMs: 2500 });
    expect(rows.find((row) => row.questionId === "q-2")?.clientSeq).toBe(3);
  });

  it("[FR-TAKE-06][NFR-REL-01] never hands out the same clientSeq to two tabs writing at the same time", async () => {
    const factory = new IDBFactory();
    const tabA = await IndexedDbDraftStore.open({ factory });
    const tabB = await IndexedDbDraftStore.open({ factory });
    expect(tabB.clientId).toBe(tabA.clientId);

    const saved = await Promise.all(Array.from({ length: 10 }, (_, n) =>
      (n % 2 ? tabA : tabB).saveChange(scope, `q-${n}`, reading(String(n)), stamp)));
    expect(new Set(saved.map((row) => row.clientSeq)).size).toBe(10);
    expect(Math.max(...saved.map((row) => row.clientSeq))).toBe(10);
  });

  it("[NFR-SEC-01] isolates drafts by organisation, user and attempt", async () => {
    const store = await IndexedDbDraftStore.open({ factory: new IDBFactory() });
    await store.saveChange(scope, "q-1", reading("mine"), stamp);
    await store.saveChange({ ...scope, userId: "student-2" }, "q-1", reading("other student"), stamp);
    await store.saveChange({ ...scope, attemptId: "attempt-2" }, "q-1", reading("other attempt"), stamp);

    const rows = await store.loadAttempt(scope);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ key: "org-1:student-1:attempt-1:q-1", answer: reading("mine") });

    await store.clearAttempt(scope);
    expect(await store.loadAttempt(scope)).toEqual([]);
    expect(await store.loadAttempt({ ...scope, attemptId: "attempt-2" })).toHaveLength(1);
  });

  it("[NFR-REL-01][NFR-REL-03] marks a change synced only when the ACK matches the stored clientSeq", async () => {
    const store = await IndexedDbDraftStore.open({ factory: new IDBFactory() });
    const first = await store.saveChange(scope, "q-1", reading("A"), stamp);
    const newer = await store.saveChange(scope, "q-1", reading("B"), stamp);

    // ACK của lần gửi cũ đến sau khi học sinh đã sửa tiếp: không được xóa change mới hơn.
    const stale = await store.applyOutcomes(scope, [outcome(first)]);
    expect(stale.synced).toBe(0);
    expect(await store.listPending(scope)).toMatchObject([{ clientSeq: newer.clientSeq, answer: reading("B") }]);

    const fresh = await store.applyOutcomes(scope, [outcome(newer)]);
    expect(fresh.synced).toBe(1);
    expect(await store.listPending(scope)).toEqual([]);
  });

  it("[TC-183][AC4-US-TAKE-06][NFR-REL-03] adopts the server canonical row on SUPERSEDED and flags REJECTED changes for the student", async () => {
    const store = await IndexedDbDraftStore.open({ factory: new IDBFactory() });
    const q1 = await store.saveChange(scope, "q-1", reading("A"), stamp);
    const q2 = await store.saveChange(scope, "q-2", reading("C"), stamp);
    const base = outcome(q1).canonical!;

    const result = await store.applyOutcomes(scope, [
      outcome(q1, { status: "SUPERSEDED", canonical: { ...base, value: "D", clientSeq: 9 } }),
      outcome(q2, { status: "REJECTED", code: "CHANGE_AFTER_CUTOFF", canonical: null }),
    ]);

    expect(result.replaced.map((row) => row.answer)).toEqual([reading("D")]);
    expect(result.rejected).toMatchObject([{ questionId: "q-2", syncStatus: "rejected", rejectCode: "CHANGE_AFTER_CUTOFF" }]);
    expect(await store.listPending(scope)).toEqual([]);
  });

  it("[NFR-REL-03] maps a Writing canonical value back to the essay", () => {
    const record: LocalDraftRecord = {
      key: "k", attemptKey: "a", questionId: "essay", answer: { kind: "writing", essay: "draft" },
      clientId: "c", clientSeq: 1, anchorToken: "t", elapsedMs: 0, syncStatus: "pending", rejectCode: null, savedAt: 0,
    };
    const reduced = reduceOutcome(record, { ...outcome(record), status: "SUPERSEDED", canonical: { ...outcome(record).canonical!, value: "server essay" } });
    expect(reduced?.next.answer).toEqual({ kind: "writing", essay: "server essay" });
    expect(reduceOutcome(undefined, outcome(record))).toBeNull();
  });

  it("[FR-TAKE-06] falls back to an in-memory store when IndexedDB cannot be opened", async () => {
    const broken = { open: () => { throw new DOMException("blocked", "SecurityError"); } } as unknown as IDBFactory;
    const store = await openDraftStore({ factory: broken });
    expect(store).toBeInstanceOf(MemoryDraftStore);
    expect(store.mode).toBe("memory");

    const saved = await store.saveChange(scope, "q-1", reading("A"), stamp);
    expect(await store.listPending(scope)).toEqual([saved]);
    await store.applyOutcomes(scope, [outcome(saved)]);
    expect(await store.listPending(scope)).toEqual([]);
    await store.clearAttempt(scope);
    expect(await store.loadAttempt(scope)).toEqual([]);
  });
});

describe("ElapsedClock (T-023 spike)", () => {
  it("[NFR-TIME-01] stamps changes with monotonic elapsed time since the anchor and refuses to stamp without one", () => {
    let now = 10_000;
    const clock = new ElapsedClock(() => now);
    expect(clock.stamp()).toBeNull();

    clock.setAnchor("anchor-1");
    now += 1234.4;
    expect(clock.stamp()).toEqual({ anchorToken: "anchor-1", elapsedMs: 1234 });

    clock.setAnchor(null);
    expect(clock.hasAnchor).toBe(false);
    expect(clock.stamp()).toBeNull();
  });
});

describe("localDraftStore per-user drafts (T-028 logout)", () => {
  it("[NFR-SEC-01] lists and clears every attempt of one user without touching another user's drafts", async () => {
    const factory = new IDBFactory();
    const store = await IndexedDbDraftStore.open({ factory });
    const owner = { orgId: scope.orgId, userId: scope.userId };
    await store.saveChange(scope, "q-1", reading("A"), stamp);
    await store.saveChange({ ...scope, attemptId: "attempt-2" }, "q-2", reading("B"), stamp);
    // userId là tiền tố của userId khác: không được lẫn.
    await store.saveChange({ ...scope, userId: "student-10" }, "q-3", reading("C"), stamp);
    expect((await store.listUserDrafts(owner)).map((row) => row.questionId)).toEqual(["q-1", "q-2"]);
    await store.clearUser(owner);
    expect(await store.listUserDrafts(owner)).toEqual([]);
    expect(await store.listUserDrafts({ ...owner, userId: "student-10" })).toHaveLength(1);
    store.close();
  });

  it("[NFR-TIME-01] anchors at the time the server response arrived, not when the clock object was set up", () => {
    let now = 5000;
    const clock = new ElapsedClock(() => now);
    clock.setAnchor("anchor-1", 4000);
    expect(clock.stamp()).toEqual({ anchorToken: "anchor-1", elapsedMs: 1000 });
    now = 5500;
    expect(clock.stamp()?.elapsedMs).toBe(1500);
  });
});
