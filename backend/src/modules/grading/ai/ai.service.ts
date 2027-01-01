import type { AiJob, Prisma } from "@prisma/client";
import { prisma } from "../../../shared/db/prisma.js";
import { AppError, errors } from "../../../shared/http/errors.js";
import { runIdempotent } from "../../../shared/http/idempotency.js";
import { type AttemptClock, dbClock } from "../../attempt/attempt.clock.js";
import { assertWritingOwner, loadWritingSubmission } from "../../attempt/attempt.writing-port.js";
import type { AuthUser } from "../../auth/auth.types.js";
import { type AiProvider, createAiProvider, PROMPT_VERSION } from "./ai.provider.js";
import { hashInput } from "./ai.validate.js";

/** NFR-PERF-02: 90 giây tính từ lúc tiếp nhận (queued_at), gồm cả các lần thử lại. */
export const AI_DEADLINE_MS = 90_000;
/** Chặn bài trống và bài quá dài trước khi gọi LLM (chốt ở kế hoạch T-039). */
const MAX_WORDS = 2_000;
const MAX_CHARS = 20_000;

export interface AiDeps {
  enabled: boolean;
  provider: AiProvider | null;
  clock: AttemptClock;
}

export function defaultAiDeps(env: NodeJS.ProcessEnv = process.env): AiDeps {
  const enabled = env.FEATURE_AI_SUGGEST === "true";
  return { enabled, provider: enabled ? createAiProvider(env) : null, clock: dbClock };
}

const expiresAt = (job: AiJob) => new Date(job.queuedAt.getTime() + AI_DEADLINE_MS);

/** Trạng thái theo giờ DB: job quá hạn là thất bại ngay cả khi worker chưa kịp ghi (worker dừng, server khởi động lại). */
function viewStatus(job: AiJob, now: Date) {
  if (job.status === "succeeded") return "SUCCEEDED" as const;
  if (job.status === "failed" || job.status === "timeout" || now >= expiresAt(job)) return "FAILED" as const;
  return job.status === "running" ? "RUNNING" as const : "PENDING" as const;
}

function toAck(job: AiJob, now: Date) {
  return {
    jobId: job.id, status: viewStatus(job, now),
    requestedAt: job.queuedAt.toISOString(), expiresAt: expiresAt(job).toISOString(),
  };
}

/** Kết thúc các job quá 90 giây, kể cả job mồ côi do server dừng giữa chừng. */
// AC: AC2-US-GRD-05
export function expireJobs(db: Prisma.TransactionClient, now: Date, targetId?: string) {
  return db.aiJob.updateMany({
    where: {
      status: { in: ["queued", "running"] }, queuedAt: { lte: new Date(now.getTime() - AI_DEADLINE_MS) },
      ...(targetId ? { targetType: "attempt", targetId } : {}),
    },
    data: { status: "timeout", error: "AI_TIMEOUT", finishedAt: now },
  });
}

/** API-37: chỉ tạo hoặc dùng lại job; không gọi LLM trong request (NFR-PERF-02, SEQ-17). */
// AC: AC1-US-GRD-05
export async function requestSuggestion(user: AuthUser, attemptId: string, operationKey: string, deps: AiDeps) {
  await assertWritingOwner(user, attemptId, prisma); // Kiểm lại quyền cả khi replay operationKey.
  return runIdempotent({ user, operation: "API-37", resource: attemptId, key: operationKey, payload: { operationKey } },
    async (tx) => {
      // Khóa Attempt nên hai request song song không thể tạo hai job.
      const { essay, wordCount } = await loadWritingSubmission(user, attemptId, tx, true);
      if (!essay.trim() || wordCount > MAX_WORDS || essay.length > MAX_CHARS) {
        throw errors.validation([{
          path: "/attemptId", code: "ESSAY_NOT_SUPPORTED",
          message: `Gợi ý AI chỉ dùng cho bài không trống và tối đa ${MAX_WORDS} từ.`,
        }]);
      }
      const now = await deps.clock.now(tx);
      await expireJobs(tx, now, attemptId);

      const target = { orgId: user.orgId, type: "grade_writing", targetType: "attempt", targetId: attemptId };
      const input = { requestedBy: user.id, inputHash: hashInput(PROMPT_VERSION, essay), promptVersion: PROMPT_VERSION };
      const model = deps.provider?.model ?? null;
      // So cả model: kết quả giả lập không được dùng lại như gợi ý thật khi đổi AI_PROVIDER.
      const done = await tx.aiJob.findFirst({
        where: { ...target, ...input, model, status: "succeeded" }, orderBy: { queuedAt: "desc" },
      });
      if (done) return { status: 200, body: { data: toAck(done, now) } };

      const active = await tx.aiJob.findFirst({ where: { ...target, status: { in: ["queued", "running"] } } });
      if (active) {
        const same = active.requestedBy === input.requestedBy && active.inputHash === input.inputHash
          && active.promptVersion === input.promptVersion;
        if (!same) throw new AppError(409, "AI_JOB_IN_PROGRESS", "Đang có yêu cầu gợi ý AI khác cho bài này.");
        return { status: 202, body: { data: toAck(active, now) } };
      }
      const job = await tx.aiJob.create({ data: { ...target, ...input, model, queuedAt: now } });
      return { status: 202, body: { data: toAck(job, now) } };
    });
}

/** API-38: chỉ người yêu cầu và vẫn sở hữu lớp mới đọc được. */
export async function getSuggestionStatus(user: AuthUser, jobId: string, deps: AiDeps) {
  const job = await prisma.aiJob.findFirst({
    where: { id: jobId, orgId: user.orgId, requestedBy: user.id, type: "grade_writing", targetType: "attempt" },
  });
  if (!job) throw errors.notFound();
  await assertWritingOwner(user, job.targetId, prisma);
  const ack = toAck(job, await deps.clock.now(prisma));
  if (ack.status === "SUCCEEDED") return { ...ack, suggestion: job.result };
  if (ack.status === "FAILED") return { ...ack, errorCode: job.error ?? "AI_TIMEOUT" };
  return ack;
}
