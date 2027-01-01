import { afterEach, describe, expect, it, vi } from "vitest";
import { clearUserDrafts, flushUserDrafts } from "../live/logoutDrafts.ts";
import { MemoryDraftStore } from "../storage/localDraftStore.ts";
import { SyncTransportError, type SyncTransport } from "../storage/syncTransport.ts";
import type { SyncAck, SyncInput } from "../storage/syncTypes.ts";

const owner = { orgId: "org", userId: "u1" };
const stamp = { anchorToken: "t", elapsedMs: 0 };

/** MemoryDraftStore dùng chung giữa các lần "mở" (close() không xóa dữ liệu). */
async function seededStore() {
  const store = new MemoryDraftStore();
  await store.saveChange({ ...owner, attemptId: "open" }, "q1", { kind: "reading", value: "A", markedForReview: false }, stamp);
  await store.saveChange({ ...owner, attemptId: "open" }, "q2", { kind: "writing", essay: "hi" }, stamp);
  await store.saveChange({ ...owner, attemptId: "closed" }, "q3", { kind: "reading", value: "B", markedForReview: false }, stamp);
  await store.saveChange({ orgId: "org", userId: "u2", attemptId: "other" }, "q9", { kind: "reading", value: "C", markedForReview: false }, stamp);
  return store;
}

function transport(handler: (attemptId: string, input: SyncInput) => SyncAck | Error): SyncTransport & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async sync(attemptId, input) {
      calls.push(attemptId);
      const result = handler(attemptId, input);
      if (result instanceof Error) throw result;
      return result;
    },
    resume: vi.fn(),
  };
}

const ackAll = (attemptId: string, input: SyncInput): SyncAck => ({
  attemptId, startedAt: "", endsAt: "", serverNow: "", closeAt: "", anchorToken: "t",
  outcomes: input.changes.map((change) => ({
    clientId: change.clientId, clientSeq: change.clientSeq, questionId: change.questionId, status: "APPLIED", code: null, canonical: null,
  })),
});

afterEach(() => vi.restoreAllMocks());

describe("logout with exam drafts on the device (T-028)", () => {
  it("[TC-077][AC4-US-AUTH-02][FR-TAKE-06] syncs the user's pending changes per attempt and ignores attempts that are already closed", async () => {
    const store = await seededStore();
    const fake = transport((attemptId, input) => attemptId === "closed"
      ? new SyncTransportError("closed", "closed", 409, "ATTEMPT_CLOSED")
      : ackAll(attemptId, input));
    await expect(flushUserDrafts(owner, { transport: fake, openStore: async () => store })).resolves.toBe(0);
    expect(fake.calls.sort()).toEqual(["closed", "open"]);
    expect((await store.listPending({ ...owner, attemptId: "open" }))).toEqual([]);
  });

  it("[FR-TAKE-06] counts changes that could not reach the server so the UI can warn before deleting them", async () => {
    const store = await seededStore();
    const fake = transport(() => new TypeError("Failed to fetch"));
    await expect(flushUserDrafts(owner, { transport: fake, openStore: async () => store })).resolves.toBe(3);
    vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    const offline = transport(ackAll);
    await expect(flushUserDrafts(owner, { transport: offline, openStore: async () => store })).resolves.toBe(3);
    expect(offline.calls).toEqual([]);
  });

  it("[NFR-SEC-01] clears only the signed-out user's drafts", async () => {
    const store = await seededStore();
    await clearUserDrafts(owner, async () => store);
    expect(await store.listUserDrafts(owner)).toEqual([]);
    expect(await store.listUserDrafts({ orgId: "org", userId: "u2" })).toHaveLength(1);
  });
});
