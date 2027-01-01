import type { AiJob, Prisma } from "@prisma/client";
import { prisma } from "../../../shared/db/prisma.js";
import { loadWritingInput } from "../../attempt/attempt.writing-port.js";
import { type AiOutput, describeAiError } from "./ai.provider.js";
import { AI_DEADLINE_MS, type AiDeps, expireJobs } from "./ai.service.js";
import { parseSuggestion } from "./ai.validate.js";

/**
 * Worker gợi ý AI (FR-GRD-07, NFR-PERF-02, NFR-SEC-04, SEQ-17). Không giữ transaction khi gọi LLM.
 * Chỉ ghi bảng ai_jobs: không bao giờ ghi điểm, trạng thái chấm hay công bố (BR-AUTH-08).
 */

const MAX_CALLS = 3; // 1 lần đầu + tối đa 2 lần thử lại khi kết quả không hợp lệ (BR-GRD-06)
const CONCURRENCY = 3;
const POLL_MS = 1_000;
const BUDGET_USD = 10; // feasibility-report §3.1
const BUDGET_WARNING_USD = 5;

type Outcome =
  | { status: "succeeded"; result: Prisma.InputJsonValue }
  | { status: "failed"; error: "AI_UNAVAILABLE" | "AI_INVALID_RESULT" | "AI_BUDGET_EXCEEDED" }
  | { status: "timeout"; error: "AI_TIMEOUT" };

const TIMEOUT: Outcome = { status: "timeout", error: "AI_TIMEOUT" };

/** Nhận job cũ nhất; SKIP LOCKED để nhiều worker không nhận trùng. */
async function claimJob(now: Date): Promise<AiJob | null> {
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    UPDATE ai_jobs SET status = 'running', started_at = ${now}
    WHERE id = (
      SELECT id FROM ai_jobs WHERE status = 'queued' ORDER BY queued_at LIMIT 1 FOR UPDATE SKIP LOCKED
    ) RETURNING id`;
  return rows.length === 0 ? null : prisma.aiJob.findUniqueOrThrow({ where: { id: rows[0].id } });
}

async function spentUsd(): Promise<number> {
  const { _sum } = await prisma.aiJob.aggregate({ _sum: { costUsd: true } });
  return Number(_sum.costUsd ?? 0);
}

/** Dừng đúng hạn kể cả khi provider không phản ứng với signal. null = hết giờ. */
async function callWithDeadline(
  call: (signal: AbortSignal) => Promise<AiOutput>, timeoutMs: number,
): Promise<AiOutput | null> {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
      controller.abort();
    }, timeoutMs);
  });
  try {
    return await Promise.race([call(controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// AC: AC2-US-GRD-05
async function runJob(job: AiJob, deps: AiDeps): Promise<Outcome> {
  const { provider, clock } = deps;
  const input = await loadWritingInput(job.orgId, job.targetId, prisma);
  // Model khác lúc tiếp nhận nghĩa là cấu hình vừa đổi: không ghi kết quả dưới tên model cũ.
  if (!provider || !input || provider.model !== job.model) return { status: "failed", error: "AI_UNAVAILABLE" };

  for (let call = 0; call < MAX_CALLS; call += 1) {
    const remaining = job.queuedAt.getTime() + AI_DEADLINE_MS - (await clock.now(prisma)).getTime();
    if (remaining <= 0) return TIMEOUT;
    const spent = await spentUsd();
    if (spent >= BUDGET_USD) return { status: "failed", error: "AI_BUDGET_EXCEEDED" };

    let output: AiOutput | null;
    try {
      output = await callWithDeadline((signal) => provider.suggest(input, { signal, timeoutMs: remaining }), remaining);
    } catch (err) {
      console.error("ai: dịch vụ AI lỗi", job.id, describeAiError(err));
      return { status: "failed", error: "AI_UNAVAILABLE" };
    }
    if (!output) return TIMEOUT;
    // Ghi ngay sau mỗi lần gọi để không mất chi phí của kết quả sai hoặc đến muộn.
    await prisma.aiJob.update({
      where: { id: job.id },
      data: {
        retryCount: call, tokensIn: { increment: output.tokensIn }, tokensOut: { increment: output.tokensOut },
        costUsd: { increment: output.costUsd },
      },
    });
    if (spent < BUDGET_WARNING_USD && spent + output.costUsd >= BUDGET_WARNING_USD) {
      console.warn(`ai: chi phí AI đã chạm ${BUDGET_WARNING_USD} USD (trần ${BUDGET_USD} USD)`);
    }
    if ((await clock.now(prisma)).getTime() >= job.queuedAt.getTime() + AI_DEADLINE_MS) return TIMEOUT;
    const suggestion = parseSuggestion(output.text, input.essay);
    if (suggestion) return { status: "succeeded", result: suggestion as unknown as Prisma.InputJsonValue };
  }
  return { status: "failed", error: "AI_INVALID_RESULT" };
}

/** Xử lý tối đa một job; trả false khi hàng đợi trống. */
// AC: AC3-US-GRD-05
export async function processNextJob(deps: AiDeps): Promise<boolean> {
  const now = await deps.clock.now(prisma);
  await expireJobs(prisma, now);
  const job = await claimJob(now);
  if (!job) return false;
  let outcome: Outcome;
  try {
    outcome = await runJob(job, deps);
  } catch (err) {
    console.error("ai: lỗi khi xử lý job", job.id, describeAiError(err));
    outcome = { status: "failed", error: "AI_UNAVAILABLE" };
  }
  // Chỉ ghi khi job còn chạy: job đã bị đánh dấu quá hạn thì kết quả đến muộn bị bỏ.
  await prisma.aiJob.updateMany({
    where: { id: job.id, status: "running" }, data: { ...outcome, finishedAt: await deps.clock.now(prisma) },
  });
  return true;
}

/** Gọi từ server.ts khi FEATURE_AI_SUGGEST bật (không gọi trong createApp). */
export function startAiWorker(deps: AiDeps) {
  let active = 0;
  const run = async () => {
    active += 1;
    try {
      while (await processNextJob(deps));
    } catch (err) {
      console.error("ai: lượt xử lý lỗi", describeAiError(err));
    } finally {
      active -= 1;
    }
  };
  const timer = setInterval(() => {
    if (active < CONCURRENCY) void run();
  }, POLL_MS);
  timer.unref();
  return () => clearInterval(timer);
}
