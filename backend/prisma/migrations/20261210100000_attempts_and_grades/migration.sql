-- H1 (sprint-2-planning §3, specs/006-attempt-engine): bảng chung cho AttemptManagement (attempts, attempt_answers)
-- và GradingManagement (grades, grade_items) theo database-design.md §7, §8.

-- CreateTable
CREATE TABLE "attempts" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "submit_source" TEXT,
    "started_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "submitted_at" TIMESTAMPTZ(6),
    "last_synced_at" TIMESTAMPTZ(6),
    "raw_score" INTEGER,
    "max_score" INTEGER,
    "band" DECIMAL(2,1),
    "result_status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempt_answers" (
    "attempt_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "response" JSONB NOT NULL,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "client_ts" TIMESTAMPTZ(6) NOT NULL,
    "client_seq" INTEGER NOT NULL,
    "server_updated_at" TIMESTAMPTZ(6) NOT NULL,
    "is_correct" BOOLEAN,
    "score" INTEGER,

    CONSTRAINT "attempt_answers_pkey" PRIMARY KEY ("attempt_id","question_id")
);

-- CreateTable
CREATE TABLE "grades" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "grader_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "overall_band" DECIMAL(2,1),
    "general_comment" TEXT,
    "ai_job_id" UUID,
    "version" INTEGER NOT NULL DEFAULT 1,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "grades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grade_items" (
    "grade_id" UUID NOT NULL,
    "criterion" TEXT NOT NULL,
    "band" DECIMAL(2,1),
    "comment" TEXT,
    "ai_band" DECIMAL(2,1),
    "ai_comment" TEXT,

    CONSTRAINT "grade_items_pkey" PRIMARY KEY ("grade_id","criterion")
);

-- CreateIndex
CREATE INDEX "attempts_student_id_submitted_at_idx" ON "attempts"("student_id", "submitted_at");

-- CreateIndex
CREATE UNIQUE INDEX "attempts_assignment_id_student_id_key" ON "attempts"("assignment_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "grades_attempt_id_question_id_key" ON "grades"("attempt_id", "question_id");

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grades" ADD CONSTRAINT "grades_grader_id_fkey" FOREIGN KEY ("grader_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_grade_id_fkey" FOREIGN KEY ("grade_id") REFERENCES "grades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Các ràng buộc Prisma không biểu diễn được (database-design.md §1: enum = text + CHECK; band numeric(2,1) 0–9 bước 0,5).

-- attempts (database-design.md §7)
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_status_check" CHECK ("status" IN ('in_progress', 'submitted'));
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_submit_source_check" CHECK ("submit_source" IN ('manual', 'client_timeout', 'server_close'));
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_result_status_check" CHECK ("result_status" IN ('pending', 'graded'));
-- ends_at = least(started_at + duration, due_at): bắt đầu đúng deadline thì còn 0 giây (API contract §7.2).
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_ends_after_start_check" CHECK ("ends_at" >= "started_at");
-- Đã nộp thì có thời điểm nộp và nguồn nộp; đang làm thì chưa có cả hai.
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_submission_state_check" CHECK (
    ("status" = 'in_progress' AND "submitted_at" IS NULL AND "submit_source" IS NULL)
    OR ("status" = 'submitted' AND "submitted_at" IS NOT NULL AND "submit_source" IS NOT NULL)
);
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_graded_after_submit_check" CHECK ("result_status" = 'pending' OR "status" = 'submitted');
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_band_check" CHECK ("band" IS NULL OR ("band" BETWEEN 0 AND 9 AND "band" * 2 = trunc("band" * 2)));
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_score_check" CHECK (
    ("raw_score" IS NULL OR "raw_score" >= 0)
    AND ("max_score" IS NULL OR "max_score" >= 0)
    AND ("raw_score" IS NULL OR "max_score" IS NULL OR "raw_score" <= "max_score")
);

-- Job tự đóng bài quét attempt đang làm theo ends_at (database-design.md §7, §11; SEQ-14).
CREATE INDEX "attempts_ends_at_in_progress_idx" ON "attempts"("ends_at") WHERE "status" = 'in_progress';

-- attempt_answers (database-design.md §7)
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_response_object_check" CHECK (jsonb_typeof("response") = 'object');
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_client_seq_check" CHECK ("client_seq" >= 1);
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_score_check" CHECK ("score" IS NULL OR "score" >= 0);

-- grades (database-design.md §8)
ALTER TABLE "grades" ADD CONSTRAINT "grades_status_check" CHECK ("status" IN ('draft', 'published'));
ALTER TABLE "grades" ADD CONSTRAINT "grades_overall_band_check" CHECK ("overall_band" IS NULL OR ("overall_band" BETWEEN 0 AND 9 AND "overall_band" * 2 = trunc("overall_band" * 2)));
-- Công bố thì phải có band tổng và thời điểm công bố; nháp thì chưa công bố (BR-GRD-05).
ALTER TABLE "grades" ADD CONSTRAINT "grades_publication_check" CHECK (
    ("status" = 'draft' AND "published_at" IS NULL)
    OR ("status" = 'published' AND "published_at" IS NOT NULL AND "overall_band" IS NOT NULL)
);
ALTER TABLE "grades" ADD CONSTRAINT "grades_version_check" CHECK ("version" >= 1);

-- grade_items (database-design.md §8). Thêm TA/FC/P ở Phase 2 bằng cách sửa CHECK.
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_criterion_check" CHECK ("criterion" IN ('TR', 'CC', 'LR', 'GRA'));
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_band_check" CHECK ("band" IS NULL OR ("band" BETWEEN 0 AND 9 AND "band" * 2 = trunc("band" * 2)));
ALTER TABLE "grade_items" ADD CONSTRAINT "grade_items_ai_band_check" CHECK ("ai_band" IS NULL OR ("ai_band" BETWEEN 0 AND 9 AND "ai_band" * 2 = trunc("ai_band" * 2)));
