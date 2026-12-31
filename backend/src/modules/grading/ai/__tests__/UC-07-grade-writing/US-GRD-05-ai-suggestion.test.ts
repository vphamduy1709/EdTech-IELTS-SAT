import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../../../../app.js";
import { prisma } from "../../../../../shared/db/prisma.js";
import { createUser, loginCookie } from "../../../../../test/db.js";
import { baseTime, essayChange, ORIGIN, setupAssignment, start, submit } from "../../../../attempt/__tests__/fixtures.js";
import type { AiOutput, AiProvider } from "../../ai.provider.js";
import { type AiDeps, defaultAiDeps } from "../../ai.service.js";
import { processNextJob, startAiWorker } from "../../ai.worker.js";

const ESSAY = "Some people believes cars are bad.";
const item = { score: 6.5, comment: "Nhận xét" };
const issue = { type: "GRAMMAR", quote: "people believes", explanation: "people believe" };
const good = JSON.stringify({ scores: { TR: item, CC: item, LR: item, GRA: item }, issues: [issue] });
const output = (text: string, costUsd = 0.001): AiOutput => ({ text, tokensIn: 100, tokensOut: 50, costUsd });

async function fixture(opts: { skill?: "reading" | "writing"; submitted?: boolean; essay?: string; enabled?: boolean } = {}) {
  const t0 = baseTime();
  const s = await setupAssignment({ skill: opts.skill ?? "writing", t0 });
  const { attemptId, anchorToken } = (await start(s)).body.data;
  if (opts.submitted ?? true) {
    const changes = s.questionIds.essay ? [essayChange(anchorToken, s.questionIds.essay, 0, opts.essay ?? ESSAY)] : [];
    expect((await submit(s, attemptId, { changes })).status).toBe(200);
  }
  const suggest = vi.fn<AiProvider["suggest"]>(async () => output(good));
  const deps: AiDeps = { enabled: opts.enabled ?? true, provider: { model: "test-model", suggest }, clock: s.time.clock };
  const app = createApp(undefined, { clock: s.time.clock }, deps);
  const ask = (key: string = randomUUID(), cookie = s.teacherCookie) =>
    request(app).post(`/api/v1/attempts/${attemptId}/ai-suggestions`)
      .set("Cookie", cookie).set("Origin", ORIGIN).send({ operationKey: key });
  const poll = (jobId: string, cookie = s.teacherCookie) =>
    request(app).get(`/api/v1/ai-suggestions/${jobId}`).set("Cookie", cookie);
  const later = (seconds: number) => s.time.set(new Date(t0.getTime() + seconds * 1000));
  return { s, app, attemptId, deps, suggest, ask, poll, later };
}

describe("[UC-07][US-GRD-05][FR-GRD-07][NFR-PERF-02][NFR-SEC-04] gợi ý chấm Writing bằng AI", () => {
  it("[TC-036][AC1-US-GRD-05][AC3-US-GRD-05] acknowledges within 300 ms without calling the AI, then returns the suggestion", async () => {
    const { s, ask, poll, deps, suggest, attemptId } = await fixture();
    await poll(randomUUID()).expect(404); // làm nóng kết nối DB trước khi đo
    const began = performance.now();
    const ack = await ask().expect(202);
    expect(performance.now() - began).toBeLessThan(300);
    expect(suggest).not.toHaveBeenCalled();
    const { jobId, requestedAt, expiresAt } = ack.body.data;
    expect(ack.body.data).toEqual({ jobId, status: "PENDING", requestedAt, expiresAt });
    expect(Date.parse(expiresAt) - Date.parse(requestedAt)).toBe(90_000);
    expect((await poll(jobId).expect(200)).body.data).toEqual(ack.body.data);

    suggest.mockImplementationOnce(async () => {
      expect((await poll(jobId)).body.data.status).toBe("RUNNING");
      return output(good);
    });
    expect(await processNextJob(deps)).toBe(true);
    expect(await processNextJob(deps)).toBe(false);
    expect(suggest.mock.calls[0][0]).toEqual({ prompt: "Discuss both views.", essay: ESSAY });
    expect((await poll(jobId)).body.data).toEqual({
      ...ack.body.data, status: "SUCCEEDED",
      suggestion: { scores: ["TR", "CC", "LR", "GRA"].map((criterion) => ({ criterion, ...item })), issues: [issue] },
    });

    // BR-AUTH-08: AI không ghi điểm, bản chấm hay trạng thái công bố.
    expect(await prisma.grade.count()).toBe(0);
    expect(await prisma.gradeItem.count()).toBe(0);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } })).toMatchObject({ band: null, resultStatus: "pending" });
    const result = await request(s.app).get(`/api/v1/attempts/${attemptId}/result`).set("Cookie", s.cookie).expect(200);
    expect(JSON.stringify(result.body)).not.toMatch(/suggestion|6\.5/);
  });

  it("[TC-036][AC1-US-GRD-05] reuses a finished suggestion and replays the same operation key", async () => {
    const { ask, deps, suggest } = await fixture();
    const first = await ask("k1").expect(202);
    expect((await ask("k1").expect(202)).body).toEqual(first.body);
    expect((await ask("k2").expect(202)).body.data.jobId).toBe(first.body.data.jobId);
    await processNextJob(deps);
    const again = await ask("k3").expect(200);
    expect(again.body.data).toMatchObject({ jobId: first.body.data.jobId, status: "SUCCEEDED" });
    expect(suggest).toHaveBeenCalledTimes(1);
  });

  it("[TC-036] does not reuse a suggestion from another model", async () => {
    const { ask, deps } = await fixture();
    const first = await ask().expect(202);
    await processNextJob(deps);
    deps.provider = { ...deps.provider!, model: "other-model" };
    expect((await ask().expect(202)).body.data.jobId).not.toBe(first.body.data.jobId);
  });

  it("[TC-036] creates one job for concurrent requests", async () => {
    const { ask } = await fixture();
    const acks = await Promise.all([ask(), ask(), ask()]);
    expect(acks.map((r) => r.status)).toEqual([202, 202, 202]);
    expect(new Set(acks.map((r) => r.body.data.jobId)).size).toBe(1);
    expect(await prisma.aiJob.count()).toBe(1);
  });

  it("[TC-036] processes a job once with concurrent workers", async () => {
    const { ask, deps, suggest } = await fixture();
    await ask().expect(202);
    expect((await Promise.all([processNextJob(deps), processNextJob(deps)])).sort()).toEqual([false, true]);
    expect(suggest).toHaveBeenCalledTimes(1);
  });

  it("[TC-036][AC1-US-GRD-05] rejects a different active input with AI_JOB_IN_PROGRESS", async () => {
    const { ask } = await fixture();
    await ask().expect(202);
    await prisma.aiJob.updateMany({ data: { promptVersion: "old" } });
    expect((await ask().expect(409)).body.error.code).toBe("AI_JOB_IN_PROGRESS");
  });

  it("[TC-036][AC2-US-GRD-05] fails with AI_TIMEOUT when the response arrives after 90 seconds and allows a manual retry", async () => {
    const { ask, poll, deps, suggest, later } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    suggest.mockImplementationOnce(async () => {
      later(91);
      return output(good);
    });
    await processNextJob(deps);
    expect((await poll(jobId).expect(200)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_TIMEOUT" });
    expect(await prisma.aiJob.findFirst()).toMatchObject({ status: "timeout", result: null, tokensIn: 100 });
    const retry = (await ask().expect(202)).body.data;
    expect(retry.jobId).not.toBe(jobId);
    await processNextJob(deps);
    expect((await poll(retry.jobId)).body.data.status).toBe("SUCCEEDED");
  });

  it("[TC-036] aborts an AI service that never answers", async () => {
    const { ask, poll, deps, suggest, later } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    later(89.9);
    let signal: AbortSignal | undefined;
    suggest.mockImplementationOnce((_input, options) => {
      signal = options.signal;
      return new Promise(() => undefined);
    });
    await processNextJob(deps);
    expect(signal?.aborted).toBe(true);
    expect((await poll(jobId)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_TIMEOUT" });
  });

  it("[TC-036] reports timeout even when no worker is running, and frees the attempt for a new request", async () => {
    const { ask, poll, later } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    await prisma.aiJob.updateMany({ data: { status: "running" } }); // server dừng giữa chừng
    later(89.999);
    expect((await poll(jobId)).body.data.status).toBe("RUNNING");
    later(90);
    expect((await poll(jobId)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_TIMEOUT" });
    expect((await ask().expect(202)).body.data.jobId).not.toBe(jobId);
  });

  it("[TC-036][AC2-US-GRD-05] retries invalid output at most twice, then fails", async () => {
    const { ask, poll, deps, suggest } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    suggest.mockImplementation(async () => output("{\"scores\":{}}"));
    await processNextJob(deps);
    expect(suggest).toHaveBeenCalledTimes(3);
    expect((await poll(jobId)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_INVALID_RESULT" });
    expect(await prisma.aiJob.findFirst()).toMatchObject({ retryCount: 2, tokensIn: 300, tokensOut: 150 });
  });

  it("[TC-036] recovers when a retry is valid", async () => {
    const { ask, poll, deps, suggest } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    suggest.mockResolvedValueOnce(output("not json"));
    await processNextJob(deps);
    expect(suggest).toHaveBeenCalledTimes(2);
    expect((await poll(jobId)).body.data.status).toBe("SUCCEEDED");
  });

  it("[TC-036][AC2-US-GRD-05] stops on service error, missing provider or exhausted budget while manual grading still works", async () => {
    const { s, ask, poll, deps, suggest, attemptId } = await fixture();
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fail = async () => {
      const { jobId } = (await ask().expect(202)).body.data;
      await processNextJob(deps);
      return (await poll(jobId)).body.data.errorCode;
    };
    try {
      suggest.mockRejectedValueOnce(new Error(ESSAY));
      expect(await fail()).toBe("AI_UNAVAILABLE");
      expect(suggest).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(log.mock.calls)).not.toContain(ESSAY);
    } finally {
      log.mockRestore();
    }
    const provider = deps.provider;
    deps.provider = null;
    expect(await fail()).toBe("AI_UNAVAILABLE");
    deps.provider = provider;
    await prisma.aiJob.updateMany({ data: { costUsd: 5 } }); // 2 job × 5 USD
    expect(await fail()).toBe("AI_BUDGET_EXCEEDED");
    expect(suggest).toHaveBeenCalledTimes(1);
    await request(s.app).put(`/api/v1/attempts/${attemptId}/writing-grade/draft`)
      .set("Cookie", s.teacherCookie).set("Origin", ORIGIN).send({ scores: [{ criterion: "TR", ...item }] }).expect(200);
  });

  it("[TC-036] enforces session, role, ownership, Origin and body", async () => {
    const { s, app, ask, poll, attemptId, deps } = await fixture();
    const { jobId } = (await ask("owner").expect(202)).body.data;
    await processNextJob(deps);
    const other = await createUser({ role: "teacher", email: "another@demo.com" });
    const foreign = await loginCookie(app, other.email);
    await ask(undefined, "").expect(401);
    await ask(undefined, s.cookie).expect(403);
    await poll(jobId, s.cookie).expect(403);
    await ask(undefined, foreign).expect(404);
    await poll(jobId, foreign).expect(404);
    expect((await ask().unset("Origin").expect(403)).body.error.code).toBe("CSRF_REJECTED");
    await ask("").expect(422);
    await request(app).post(`/api/v1/attempts/${attemptId}/ai-suggestions`)
      .set("Cookie", s.teacherCookie).set("Origin", ORIGIN).send({ operationKey: "x", model: "y" }).expect(422);
    await prisma.class.update({ where: { id: s.classId }, data: { ownerId: other.id } });
    await ask("owner").expect(404); // replay cũng kiểm lại quyền
    await poll(jobId).expect(404);
  });

  it("[TC-036] rejects open attempts and Reading", async () => {
    expect((await (await fixture({ submitted: false })).ask().expect(409)).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    expect((await (await fixture({ skill: "reading", submitted: false })).ask().expect(422)).body.error.code).toBe("WRONG_EXAM_SKILL");
  });

  it.each([["blank", "  "], ["over 2000 words", "word ".repeat(2001)], ["over 20000 characters", "a".repeat(20_001)]])(
    "[TC-036] rejects a %s essay before creating a job", async (_name, essay) => {
      const { ask } = await fixture({ essay });
      expect((await ask().expect(422)).body.error.code).toBe("VALIDATION_ERROR");
      expect(await prisma.aiJob.count()).toBe(0);
    });

  it("[TC-036][AC4-US-GRD-05] returns FEATURE_DISABLED after authentication when the flag is off", async () => {
    const { ask, poll } = await fixture({ enabled: false });
    expect((await ask().expect(404)).body.error.code).toBe("FEATURE_DISABLED");
    expect((await poll(randomUUID()).expect(404)).body.error.code).toBe("FEATURE_DISABLED");
    await ask(undefined, "").expect(401);
    expect(defaultAiDeps({})).toMatchObject({ enabled: false, provider: null });
    expect(defaultAiDeps({ FEATURE_AI_SUGGEST: "true", AI_PROVIDER: "mock" })).toMatchObject({ enabled: true, provider: { model: "mock" } });
  });

  it("[TC-036] runs queued jobs from the background worker", async () => {
    const { ask, poll, deps } = await fixture();
    const { jobId } = (await ask().expect(202)).body.data;
    const stop = startAiWorker(deps);
    try {
      await vi.waitFor(async () => expect((await poll(jobId)).body.data.status).toBe("SUCCEEDED"), { timeout: 10_000, interval: 100 });
    } finally {
      stop();
    }
  });
});
