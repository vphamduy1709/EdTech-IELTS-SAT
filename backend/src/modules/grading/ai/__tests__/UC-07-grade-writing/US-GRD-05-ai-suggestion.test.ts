import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "../../../../../shared/db/prisma.js";
import { ORIGIN } from "../../../../attempt/__tests__/fixtures.js";
import { defaultAiDeps } from "../../ai.service.js";
import { processNextJob, startAiWorker } from "../../ai.worker.js";
import { aiFixture, ESSAY, good, issue, item, output } from "../ai-helpers.js";

describe("[UC-07][US-GRD-05][FR-GRD-07][NFR-PERF-02][NFR-SEC-04] gợi ý chấm Writing bằng AI", () => {
  it("[TC-036][AC1-US-GRD-05] acknowledges within 300 ms without calling the AI, then returns the suggestion", async () => {
    const { ask, poll, deps, suggest } = await aiFixture();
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
  });

  it("[TC-218][AC3-US-GRD-05] never writes scores, grades or the publish status", async () => {
    const { s, ask, poll, deps, attemptId } = await aiFixture();
    const { jobId } = (await ask().expect(202)).body.data;
    expect(await processNextJob(deps)).toBe(true);
    expect((await poll(jobId)).body.data.status).toBe("SUCCEEDED");

    // BR-AUTH-08: AI không ghi điểm, bản chấm hay trạng thái công bố.
    expect(await prisma.grade.count()).toBe(0);
    expect(await prisma.gradeItem.count()).toBe(0);
    expect(await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } })).toMatchObject({ band: null, resultStatus: "pending" });
    const result = await request(s.app).get(`/api/v1/attempts/${attemptId}/result`).set("Cookie", s.cookie).expect(200);
    expect(JSON.stringify(result.body)).not.toMatch(/suggestion|6\.5/);
  });

  it("[TECH] reuses a finished suggestion and replays the same operation key", async () => {
    const { ask, deps, suggest } = await aiFixture();
    const first = await ask("k1").expect(202);
    expect((await ask("k1").expect(202)).body).toEqual(first.body);
    expect((await ask("k2").expect(202)).body.data.jobId).toBe(first.body.data.jobId);
    await processNextJob(deps);
    const again = await ask("k3").expect(200);
    expect(again.body.data).toMatchObject({ jobId: first.body.data.jobId, status: "SUCCEEDED" });
    expect(suggest).toHaveBeenCalledTimes(1);
  });

  it("[TECH] does not reuse a suggestion from another model", async () => {
    const { ask, deps } = await aiFixture();
    const first = await ask().expect(202);
    await processNextJob(deps);
    deps.provider = { ...deps.provider!, model: "other-model" };
    expect((await ask().expect(202)).body.data.jobId).not.toBe(first.body.data.jobId);
  });

  it("[TECH] creates one job for concurrent requests", async () => {
    const { ask } = await aiFixture();
    const acks = await Promise.all([ask(), ask(), ask()]);
    expect(acks.map((r) => r.status)).toEqual([202, 202, 202]);
    expect(new Set(acks.map((r) => r.body.data.jobId)).size).toBe(1);
    expect(await prisma.aiJob.count()).toBe(1);
  });

  it("[TECH] processes a job once with concurrent workers", async () => {
    const { ask, deps, suggest } = await aiFixture();
    await ask().expect(202);
    expect((await Promise.all([processNextJob(deps), processNextJob(deps)])).sort()).toEqual([false, true]);
    expect(suggest).toHaveBeenCalledTimes(1);
  });

  it("[TECH] rejects a different active input with AI_JOB_IN_PROGRESS", async () => {
    const { ask } = await aiFixture();
    await ask().expect(202);
    await prisma.aiJob.updateMany({ data: { promptVersion: "old" } });
    expect((await ask().expect(409)).body.error.code).toBe("AI_JOB_IN_PROGRESS");
  });

  it("[TC-215][AC2-US-GRD-05] fails with AI_TIMEOUT when the response arrives after 90 seconds and allows a manual retry", async () => {
    const { ask, poll, deps, suggest, later } = await aiFixture();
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

  it("[TC-215][AC2-US-GRD-05] aborts an AI service that never answers", async () => {
    const { ask, poll, deps, suggest, later } = await aiFixture();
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

  it("[TC-215][AC2-US-GRD-05] reports timeout even when no worker is running, and frees the attempt for a new request", async () => {
    const { ask, poll, later } = await aiFixture();
    const { jobId } = (await ask().expect(202)).body.data;
    await prisma.aiJob.updateMany({ data: { status: "running" } }); // server dừng giữa chừng
    later(89.999);
    expect((await poll(jobId)).body.data.status).toBe("RUNNING");
    later(90);
    expect((await poll(jobId)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_TIMEOUT" });
    expect((await ask().expect(202)).body.data.jobId).not.toBe(jobId);
  });

  it("[TC-216][AC2-US-GRD-05] retries invalid output at most twice, then fails", async () => {
    const { ask, poll, deps, suggest } = await aiFixture();
    const { jobId } = (await ask().expect(202)).body.data;
    suggest.mockImplementation(async () => output("{\"scores\":{}}"));
    await processNextJob(deps);
    expect(suggest).toHaveBeenCalledTimes(3);
    expect((await poll(jobId)).body.data).toMatchObject({ status: "FAILED", errorCode: "AI_INVALID_RESULT" });
    expect(await prisma.aiJob.findFirst()).toMatchObject({ retryCount: 2, tokensIn: 300, tokensOut: 150 });
  });

  it("[TC-216][AC2-US-GRD-05] recovers when a retry is valid", async () => {
    const { ask, poll, deps, suggest } = await aiFixture();
    const { jobId } = (await ask().expect(202)).body.data;
    suggest.mockResolvedValueOnce(output("not json"));
    await processNextJob(deps);
    expect(suggest).toHaveBeenCalledTimes(2);
    expect((await poll(jobId)).body.data.status).toBe("SUCCEEDED");
  });

  it("[TC-217][AC2-US-GRD-05] stops on service error, missing provider or exhausted budget while manual grading still works", async () => {
    const { s, ask, poll, deps, suggest, attemptId } = await aiFixture();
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

  it("[TECH] rejects open attempts and Reading", async () => {
    expect((await (await aiFixture({ submitted: false })).ask().expect(409)).body.error.code).toBe("ATTEMPT_NOT_SUBMITTED");
    expect((await (await aiFixture({ skill: "reading", submitted: false })).ask().expect(422)).body.error.code).toBe("WRONG_EXAM_SKILL");
  });

  it.each([["blank", "  "], ["over 2000 words", "word ".repeat(2001)], ["over 20000 characters", "a".repeat(20_001)]])(
    "[TECH] rejects a %s essay before creating a job", async (_name, essay) => {
      const { ask } = await aiFixture({ essay });
      expect((await ask().expect(422)).body.error.code).toBe("VALIDATION_ERROR");
      expect(await prisma.aiJob.count()).toBe(0);
    });

  it("[TC-219][AC4-US-GRD-05] returns FEATURE_DISABLED after authentication when the flag is off", async () => {
    const { ask, poll } = await aiFixture({ enabled: false });
    expect((await ask().expect(404)).body.error.code).toBe("FEATURE_DISABLED");
    expect((await poll(randomUUID()).expect(404)).body.error.code).toBe("FEATURE_DISABLED");
    await ask(undefined, "").expect(401);
    expect(defaultAiDeps({})).toMatchObject({ enabled: false, provider: null });
    expect(defaultAiDeps({ FEATURE_AI_SUGGEST: "true", AI_PROVIDER: "mock" })).toMatchObject({ enabled: true, provider: { model: "mock" } });
  });

  it("[TECH] runs queued jobs from the background worker", async () => {
    const { ask, poll, deps } = await aiFixture();
    const { jobId } = (await ask().expect(202)).body.data;
    const stop = startAiWorker(deps);
    try {
      await vi.waitFor(async () => expect((await poll(jobId)).body.data.status).toBe("SUCCEEDED"), { timeout: 10_000, interval: 100 });
    } finally {
      stop();
    }
  });
});
