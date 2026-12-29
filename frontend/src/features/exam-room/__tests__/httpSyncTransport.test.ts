import { afterEach, describe, expect, it, vi } from "vitest";
import { attemptCall, startAttempt, submitAttempt } from "../live/attempt.api.ts";
import { HttpSyncTransport } from "../live/httpSyncTransport.ts";
import { SyncTransportError } from "../storage/syncTransport.ts";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
const errorBody = (code: string, status: number) => json({ error: { code, message: code } }, status);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function failureOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error as SyncTransportError;
  }
  throw new Error("expected failure");
}

describe("HttpSyncTransport and attempt API client (T-028)", () => {
  it("[FR-TAKE-06] posts API-29 to the same origin with the session cookie and keepalive when the page is closing", async () => {
    const ack = { attemptId: "a1", outcomes: [] };
    const fetchMock = vi.fn(async () => json({ data: ack }));
    vi.stubGlobal("fetch", fetchMock);
    const input = { operationKey: "k1", changes: [] };
    await expect(new HttpSyncTransport().sync("a1", input, { keepalive: true })).resolves.toEqual(ack);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/attempts/a1/sync");
    expect(init).toMatchObject({ method: "POST", credentials: "include", keepalive: true, body: JSON.stringify(input) });
  });

  it("[FR-TAKE-07] resumes with API-31 and reports a closed attempt", async () => {
    const timing = { attemptId: "a1", startedAt: "s", endsAt: "e", serverNow: "n", closeAt: "c", anchorToken: "t2" };
    vi.stubGlobal("fetch", vi.fn(async () => json({ data: { ...timing, status: "IN_PROGRESS", answers: [] } })));
    await expect(new HttpSyncTransport().resume("a1")).resolves.toEqual({ attemptId: "a1", endsAt: "e", serverNow: "n", closeAt: "c", anchorToken: "t2" });
    vi.stubGlobal("fetch", vi.fn(async () => json({ data: { ...timing, anchorToken: null, status: "SUBMITTED", answers: [] } })));
    expect(await failureOf(new HttpSyncTransport().resume("a1"))).toMatchObject({ kind: "closed", code: "ATTEMPT_CLOSED" });
  });

  it("[FR-TAKE-06][NFR-REL-02] classifies failures the way the sync queue expects", async () => {
    const cases: Array<[Response | Error, string]> = [
      [errorBody("UNAUTHENTICATED", 401), "auth"],
      [errorBody("GRACE_EXPIRED", 409), "closed"],
      [errorBody("ATTEMPT_CLOSED", 409), "closed"],
      [errorBody("IDEMPOTENCY_CONFLICT", 409), "fatal"],
      [errorBody("INTERNAL", 503), "retryable"],
      [errorBody("VALIDATION_ERROR", 422), "fatal"],
      [new TypeError("Failed to fetch"), "network"],
    ];
    for (const [result, kind] of cases) {
      vi.stubGlobal("fetch", vi.fn(async () => {
        if (result instanceof Error) throw result;
        return result;
      }));
      expect(await failureOf(attemptCall("/attempts/a1/status"))).toMatchObject({ kind });
    }
    vi.stubGlobal("fetch", vi.fn(async () => json({})));
    expect(await failureOf(attemptCall("/x"))).toMatchObject({ kind: "fatal" });
  });

  it("[NFR-REL-02] treats a request that does not answer in time as a network failure", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    })));
    const pending = failureOf(attemptCall("/attempts/a1/status", { timeoutMs: 1000 }));
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toMatchObject({ kind: "network" });
  });

  it("[FR-TAKE-01][FR-TAKE-08] sends the operationKey to API-28 and the submission to API-30", async () => {
    const fetchMock = vi.fn(async () => json({ data: {} }));
    vi.stubGlobal("fetch", fetchMock);
    await startAttempt("as/1", "op-1");
    await submitAttempt("a1", { operationKey: "op-2", changes: [], submissionType: "AUTO" });
    const calls = fetchMock.mock.calls as unknown as Array<[string, RequestInit]>;
    expect(calls[0][0]).toBe("/api/v1/assignments/as%2F1/attempts");
    expect(JSON.parse(String(calls[0][1].body))).toEqual({ operationKey: "op-1" });
    expect(calls[1][0]).toBe("/api/v1/attempts/a1/submit");
    expect(JSON.parse(String(calls[1][1].body))).toEqual({ operationKey: "op-2", changes: [], submissionType: "AUTO" });
  });
});
