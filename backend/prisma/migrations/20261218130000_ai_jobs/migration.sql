-- T-039 (FR-GRD-07, database-design.md §9): hàng đợi gợi ý chấm Writing bằng AI.

-- CreateTable
CREATE TABLE "ai_jobs" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "target_type" TEXT NOT NULL,
    "target_id" UUID NOT NULL,
    "requested_by" UUID NOT NULL,
    "input_hash" VARCHAR(64) NOT NULL,
    "model" TEXT,
    "prompt_version" TEXT NOT NULL,
    "result" JSONB,
    "error" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "tokens_in" INTEGER NOT NULL DEFAULT 0,
    "tokens_out" INTEGER NOT NULL DEFAULT 0,
    "cost_usd" DECIMAL(10,6) NOT NULL DEFAULT 0,
    "queued_at" TIMESTAMPTZ(6) NOT NULL,
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_jobs_status_queued_at_idx" ON "ai_jobs"("status", "queued_at");

-- CreateIndex
CREATE INDEX "ai_jobs_target_type_target_id_idx" ON "ai_jobs"("target_type", "target_id");

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_ai_job_id_fkey" FOREIGN KEY ("ai_job_id") REFERENCES "ai_jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Các ràng buộc Prisma không biểu diễn được (enum = text + CHECK).
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_type_check" CHECK ("type" IN ('grade_writing'));
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_status_check" CHECK ("status" IN ('queued', 'running', 'succeeded', 'failed', 'timeout'));
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_result_check" CHECK (("status" = 'succeeded') = ("result" IS NOT NULL));
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_usage_check" CHECK ("retry_count" BETWEEN 0 AND 2 AND "tokens_in" >= 0 AND "tokens_out" >= 0 AND "cost_usd" >= 0);
