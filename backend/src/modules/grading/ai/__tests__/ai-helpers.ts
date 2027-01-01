import { randomUUID } from "node:crypto";
import request from "supertest";
import { expect, vi } from "vitest";
import { createApp } from "../../../../app.js";
import { baseTime, essayChange, ORIGIN, setupAssignment, start, submit } from "../../../attempt/__tests__/fixtures.js";
import type { AiOutput, AiProvider } from "../ai.provider.js";
import type { AiDeps } from "../ai.service.js";

export const ESSAY = "Some people believes cars are bad.";
export const item = { score: 6.5, comment: "Nhận xét" };
export const issue = { type: "GRAMMAR", quote: "people believes", explanation: "people believe" };
export const good = JSON.stringify({ scores: { TR: item, CC: item, LR: item, GRA: item }, issues: [issue] });
export const output = (text: string, costUsd = 0.001): AiOutput => ({ text, tokensIn: 100, tokensOut: 50, costUsd });

/** Bài Writing đã nộp, AI giả lập và các lời gọi API gợi ý. */
export async function aiFixture(opts: { skill?: "reading" | "writing"; submitted?: boolean; essay?: string; enabled?: boolean } = {}) {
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
