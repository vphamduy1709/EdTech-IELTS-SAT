import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { ElapsedClock } from "../storage/elapsedClock.ts";
import { IndexedDbDraftStore, MemoryDraftStore, type DraftAnswer, type DraftScope, type DraftStore } from "../storage/localDraftStore.ts";
import { encodeMockAnchor, MockSyncTransport } from "../storage/mockSyncTransport.ts";
import { SyncQueue, type SyncQueueOptions, type SyncState } from "../storage/syncQueue.ts";
import { classifyHttpFailure, failureKindOf, SyncTransportError, type SyncTransport } from "../storage/syncTransport.ts";
import type { SyncAck, SyncInput } from "../storage/syncTypes.ts";

const scope: DraftScope = { orgId: "org-1", userId: "student-1", attemptId: "attempt-1" };
const SERVER_EPOCH = Date.UTC(2026, 11, 8, 13, 0, 0);
const reading = (value: string | null): DraftAnswer => ({ kind: "reading", value, markedForReview: false });

/** Đồng hồ ảo chung cho client (performance.now) và server giả để đo đúng mốc 1 giây / 10 giây. */
function virtualTime() {
  let now = 0;
  let nextId = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const settle = async () => {
    for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  };
  return {
    now: () => now,
    scheduler: {
      setTimeout(callback: () => void, ms: number) {
        nextId += 1;
        timers.set(nextId, { at: now + ms, callback });
        return nextId;
      },
      clearTimeout(handle: unknown) {
        timers.delete(handle as number);
      },
    },
    settle,
    async advance(ms: number) {
      const end = now + ms;
      await settle();
      for (;;) {
        const due = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (!due || due[1].at > end) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].callback();
        await settle();
      }
      now = end;
      await settle();
    },
  };
}

async function setup(options: Partial<SyncQueueOptions> & { store?: DraftStore } = {}) {
  const time = virtualTime();
  let online = true;
  const store = options.store ?? new MemoryDraftStore();
  const transport = new MockSyncTransport({ now: () => SERVER_EPOCH + time.now() });
  const clock = new ElapsedClock(time.now);
  clock.setAnchor((await transport.resume(scope.attemptId)).anchorToken);
  const states: SyncState[] = [];
  const queue = new SyncQueue({
    store, scope, transport, scheduler: time.scheduler, isOnline: () => online,
    onState: (state) => states.push(state), ...options,
  });
  async function answer(questionId: string, value: string | null) {
    const record = await store.saveChange(scope, questionId, reading(value), clock.stamp()!);
    queue.notifyChange(record);
    return record;
  }
  return {
    time, store, transport, clock, queue, states, answer,
    setOnline(value: boolean) {
      online = value;
      transport.online = value;
    },
    committed: () => transport.committed(scope.attemptId).map(({ questionId, value }) => [questionId, value]),
  };
}

describe("SyncQueue (T-023 spike)", () => {
  it("[TC-019][AC1-US-TAKE-05][NFR-REL-01] sends locally saved answers to the server within 10 seconds", async () => {
    const env = await setup();
    for (const n of [1, 2, 3, 4, 5]) await env.answer(`q-${n}`, `answer-${n}`);
    expect(env.queue.snapshot).toMatchObject({ phase: "scheduled", pending: 5 });

    await env.time.advance(999);
    expect(env.committed()).toEqual([]);
    await env.time.advance(1);
    expect(env.committed()).toHaveLength(5);
    expect(env.queue.snapshot).toMatchObject({ phase: "idle", pending: 0, lastError: null });
    expect(env.transport.requests).toHaveLength(1);
  });

  it("[TC-020][AC2-US-TAKE-05][NFR-REL-02] keeps answers on the device while offline and syncs them within 10 seconds of reconnecting", async () => {
    const env = await setup();
    await env.answer("q-1", "A");
    await env.time.advance(1000);
    expect(env.committed()).toHaveLength(1);

    env.setOnline(false);
    env.queue.handleOffline();
    for (const n of [6, 7, 8, 9, 10]) await env.answer(`q-${n}`, `offline-${n}`);
    await env.time.advance(60_000);
    expect(env.committed()).toHaveLength(1);
    expect(env.queue.snapshot).toMatchObject({ phase: "offline", pending: 5 });
    expect(await env.store.listPending(scope)).toHaveLength(5);

    env.setOnline(true);
    env.queue.handleOnline();
    await env.time.advance(10_000);
    expect(env.committed()).toHaveLength(6);
    expect(env.queue.snapshot).toMatchObject({ phase: "idle", pending: 0 });
  });

  it("[TC-020][AC2-US-TAKE-05][NFR-REL-02] treats failed requests as offline even when the browser still reports a connection, and retries with the same operationKey", async () => {
    const env = await setup();
    env.transport.failNext("network", "network");
    await env.answer("q-1", "A");

    await env.time.advance(1000);
    expect(env.queue.snapshot.phase).toBe("offline");
    await env.time.advance(1000 + 2000);
    expect(env.committed()).toEqual([["q-1", "A"]]);
    const keys = env.transport.requests.map((request) => request.input.operationKey);
    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(1);
  });

  it("[NFR-REL-01] sends a change made while a request is in flight in the next request instead of dropping it", async () => {
    const env = await setup();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const slow: SyncTransport = {
      resume: (attemptId) => env.transport.resume(attemptId),
      sync: async (attemptId, input) => {
        await gate;
        return env.transport.sync(attemptId, input);
      },
    };
    const queue = new SyncQueue({ store: env.store, scope, transport: slow, scheduler: env.time.scheduler, isOnline: () => true });
    const first = await env.store.saveChange(scope, "q-1", reading("A"), env.clock.stamp()!);
    queue.notifyChange(first);
    await env.time.advance(1000);

    const second = await env.store.saveChange(scope, "q-1", reading("B"), env.clock.stamp()!);
    queue.notifyChange(second);
    release();
    await env.time.advance(0);
    await env.time.advance(0);

    expect(env.committed()).toEqual([["q-1", "B"]]);
    expect(await env.store.listPending(scope)).toEqual([]);
    expect(env.transport.requests.map((request) => request.input.changes.map((change) => change.clientSeq))).toEqual([[1], [2]]);
  });

  it("[TC-076][AC3-US-AUTH-02][FR-TAKE-07][NFR-SEC-01] stops and keeps the draft when the session expires or the attempt is closed", async () => {
    const env = await setup();
    env.transport.failNext({ status: 401, code: "UNAUTHENTICATED" });
    await env.answer("q-1", "A");
    await env.time.advance(1000);
    expect(env.queue.snapshot).toMatchObject({ phase: "stopped", stopReason: "auth", pending: 1 });

    await env.answer("q-2", "B");
    await env.time.advance(30_000);
    expect(env.transport.requests).toHaveLength(1);
    expect(await env.store.listPending(scope)).toHaveLength(2);
    await env.queue.flushNow();
    expect(env.transport.requests).toHaveLength(1);
  });

  it("[NFR-REL-02] retries server errors with backoff and moves on after the remaining batches", async () => {
    const env = await setup({ maxBatchSize: 2 });
    env.transport.failNext({ status: 503, code: "SERVICE_UNAVAILABLE" });
    for (const n of [1, 2, 3]) await env.answer(`q-${n}`, String(n));
    await env.time.advance(1000);
    expect(env.queue.snapshot.phase).toBe("retrying");
    await env.time.advance(1000);
    expect(env.committed()).toHaveLength(3);
    expect(env.transport.requests.map((request) => request.input.changes.length)).toEqual([2, 2, 1]);
  });

  it("[TC-021][AC1-US-TAKE-06][FR-TAKE-07][NFR-REL-03] resumes unsynced answers left by a previous page load", async () => {
    const env = await setup();
    await env.store.saveChange(scope, "q-1", reading("from last session"), env.clock.stamp()!);
    await env.queue.resume();
    expect(env.queue.snapshot.pending).toBe(1);
    await env.time.advance(0);
    expect(env.committed()).toEqual([["q-1", "from last session"]]);
  });

  it("[TC-180][AC1-US-TAKE-06][NFR-REL-03] sends a best-effort keepalive request on pagehide within the 64 KB limit", async () => {
    const env = await setup();
    await env.answer("q-1", "A");
    const essay = await env.store.saveChange(scope, "essay", { kind: "writing", essay: "word ".repeat(20_000) }, env.clock.stamp()!);
    env.queue.notifyChange(essay);

    const detach = env.queue.attach(window);
    window.dispatchEvent(new Event("pagehide"));
    detach();
    await env.time.settle();

    expect(env.transport.requests).toHaveLength(1);
    expect(env.transport.requests[0]).toMatchObject({ keepalive: true });
    expect(env.transport.requests[0].input.changes.map((change) => change.questionId)).toEqual(["q-1"]);
    expect(env.committed()).toEqual([["q-1", "A"]]);
    expect(await env.store.listPending(scope)).toMatchObject([{ questionId: "essay" }]);
  });

  it("[NFR-REL-02] reacts to browser online/offline events", async () => {
    const env = await setup();
    const detach = env.queue.attach(window);
    env.setOnline(false);
    window.dispatchEvent(new Event("offline"));
    expect(env.queue.snapshot.phase).toBe("offline");
    await env.answer("q-1", "A");
    await env.time.advance(1000);
    expect(env.committed()).toEqual([]);

    env.setOnline(true);
    window.dispatchEvent(new Event("online"));
    await env.time.advance(0);
    expect(env.committed()).toEqual([["q-1", "A"]]);
    detach();
    env.queue.dispose();
  });

  it("[NFR-REL-01][NFR-REL-02] works end to end on IndexedDB with real timers", async () => {
    const store = await IndexedDbDraftStore.open({ factory: new IDBFactory() });
    const transport = new MockSyncTransport();
    const clock = new ElapsedClock();
    clock.setAnchor((await transport.resume(scope.attemptId)).anchorToken);
    transport.online = false;
    const queue = new SyncQueue({ store, scope, transport, flushDelayMs: 10, retryDelaysMs: [10], isOnline: () => transport.online });

    for (const n of [1, 2, 3]) queue.notifyChange(await store.saveChange(scope, `q-${n}`, reading(String(n)), clock.stamp()!));
    await vi.waitFor(() => expect(queue.snapshot.phase).toBe("offline"));
    transport.online = true;
    queue.handleOnline();
    await vi.waitFor(() => expect(transport.committed(scope.attemptId)).toHaveLength(3));
    await vi.waitFor(() => expect(queue.snapshot.pending).toBe(0));
    queue.dispose();
    store.close();
  });
});

describe("MockSyncTransport (API-29 protocol stand-in)", () => {
  const change = (patch: Partial<{ clientId: string; clientSeq: number; elapsedMs: number; value: string; anchorToken: string }> = {}) => ({
    clientId: "client-a", clientSeq: 1, anchorToken: encodeMockAnchor({ attemptId: scope.attemptId, issuedAt: SERVER_EPOCH }),
    elapsedMs: 1000, questionId: "q-1", value: "A", markedForReview: false, ...patch,
  });
  const send = (transport: MockSyncTransport, changes: SyncInput["changes"], operationKey: string = crypto.randomUUID()) =>
    transport.sync(scope.attemptId, { operationKey, changes });
  const status = (ack: SyncAck) => ack.outcomes.map(({ status: s, code }) => [s, code]);

  it("[NFR-REL-03] applies strict last-write-wins per question by server-derived clientTs", async () => {
    let now = SERVER_EPOCH;
    const transport = new MockSyncTransport({ now: () => now });
    await transport.resume(scope.attemptId);
    now += 10_000;

    expect(status(await send(transport, [change({ elapsedMs: 5000, value: "new" })]))).toEqual([["APPLIED", null]]);
    // Thiết bị khác gửi muộn hơn nhưng change cũ hơn: không đè.
    const older = await send(transport, [change({ clientId: "client-b", elapsedMs: 3000, value: "old" })]);
    expect(status(older)).toEqual([["SUPERSEDED", null]]);
    expect(older.outcomes[0].canonical?.value).toBe("new");
    expect(status(await send(transport, [change({ clientId: "client-c", elapsedMs: 5000, value: "new" })]))).toEqual([["DUPLICATE", null]]);
    expect(status(await send(transport, [change({ clientId: "client-c", clientSeq: 2, elapsedMs: 5000, value: "tie" })])))
      .toEqual([["SUPERSEDED", "TIMESTAMP_CONFLICT"]]);
    expect(status(await send(transport, [change({ elapsedMs: 5000, value: "different payload" })]))).toEqual([["REJECTED", "SEQUENCE_CONFLICT"]]);
  });

  it("[NFR-TIME-01][NFR-TIME-02] rejects invalid anchors, future timestamps and edits after endsAt, and closes after the 30s grace", async () => {
    let now = SERVER_EPOCH;
    const transport = new MockSyncTransport({ now: () => now, durationMs: 60_000 });
    await transport.resume(scope.attemptId);
    now += 5000;

    const ack = await send(transport, [
      change({ anchorToken: "forged" }),
      change({ clientSeq: 2, elapsedMs: 9000 }),
      change({ clientSeq: 3, elapsedMs: -1 }),
    ]);
    expect(status(ack)).toEqual([["REJECTED", "INVALID_ANCHOR"], ["REJECTED", "FUTURE_TIMESTAMP"], ["REJECTED", "INVALID_ANSWER"]]);

    now = SERVER_EPOCH + 70_000;
    const late = await send(transport, [change({ clientSeq: 4, elapsedMs: 60_000 })]);
    expect(status(late)).toEqual([["REJECTED", "CHANGE_AFTER_CUTOFF"]]);
    expect(late.anchorToken).toBeNull();
    expect((await transport.resume(scope.attemptId)).anchorToken).toBeNull();

    now = SERVER_EPOCH + 91_000;
    await expect(send(transport, [change({ clientSeq: 5 })])).rejects.toMatchObject({ kind: "closed", code: "GRACE_EXPIRED" });
  });

  it("[NFR-REL-02] replays the recorded ACK for a retried operationKey and refuses a different payload under the same key", async () => {
    let now = SERVER_EPOCH;
    const transport = new MockSyncTransport({ now: () => now });
    await transport.resume(scope.attemptId);
    now += 2000;
    const first = await send(transport, [change()], "op-1");
    expect(await send(transport, [change()], "op-1")).toBe(first);
    await expect(send(transport, [change({ value: "B" })], "op-1")).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
  });

  it("[NFR-REL-02] classifies transport failures for the retry policy", () => {
    expect(classifyHttpFailure(401, "UNAUTHENTICATED")).toBe("auth");
    expect(classifyHttpFailure(409, "GRACE_EXPIRED")).toBe("closed");
    expect(classifyHttpFailure(409, "ATTEMPT_CLOSED")).toBe("closed");
    expect(classifyHttpFailure(409, "IDEMPOTENCY_CONFLICT")).toBe("fatal");
    expect(classifyHttpFailure(429, "RATE_LIMITED")).toBe("retryable");
    expect(classifyHttpFailure(503, "SERVICE_UNAVAILABLE")).toBe("retryable");
    expect(classifyHttpFailure(422, "VALIDATION_ERROR")).toBe("fatal");
    expect(failureKindOf(new TypeError("Failed to fetch"))).toBe("network");
    expect(failureKindOf(new DOMException("timeout", "AbortError"))).toBe("network");
    expect(failureKindOf(new SyncTransportError("closed", "x"))).toBe("closed");
    expect(failureKindOf(new Error("boom"))).toBe("fatal");
  });
});
