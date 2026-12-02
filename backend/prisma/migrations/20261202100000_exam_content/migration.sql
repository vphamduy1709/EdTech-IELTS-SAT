-- CreateTable
CREATE TABLE "exams" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "skill" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "band_scale_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "locked_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_sections" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "body" TEXT NOT NULL DEFAULT '',
    "settings" JSONB,

    CONSTRAINT "exam_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_groups" (
    "id" UUID NOT NULL,
    "section_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "instructions" TEXT NOT NULL DEFAULT '',
    "shared_content" JSONB,

    CONSTRAINT "question_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_keys" (
    "question_id" UUID NOT NULL,
    "answer" JSONB NOT NULL,
    "explanation" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "question_keys_pkey" PRIMARY KEY ("question_id")
);

-- CreateTable
CREATE TABLE "band_scales" (
    "id" UUID NOT NULL,
    "org_id" UUID,
    "code" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "mapping" JSONB NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "band_scales_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exams_owner_id_status_idx" ON "exams"("owner_id", "status");

-- CreateIndex
-- ERD v1 §6: UNIQUE DEFERRABLE để hoán đổi thứ tự trong transaction
ALTER TABLE "exam_sections" ADD CONSTRAINT "exam_sections_exam_id_position_key" UNIQUE ("exam_id", "position") DEFERRABLE INITIALLY IMMEDIATE;

-- CreateIndex
-- ERD v1 §6: UNIQUE DEFERRABLE để hoán đổi thứ tự trong transaction
ALTER TABLE "question_groups" ADD CONSTRAINT "question_groups_section_id_position_key" UNIQUE ("section_id", "position") DEFERRABLE INITIALLY IMMEDIATE;

-- CreateIndex
CREATE INDEX "questions_exam_id_number_idx" ON "questions"("exam_id", "number");

-- CreateIndex
-- ERD v1 §6: UNIQUE DEFERRABLE để hoán đổi thứ tự trong transaction
ALTER TABLE "questions" ADD CONSTRAINT "questions_group_id_position_key" UNIQUE ("group_id", "position") DEFERRABLE INITIALLY IMMEDIATE;

-- CreateIndex
CREATE UNIQUE INDEX "band_scales_org_id_code_key" ON "band_scales"("org_id", "code");

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_band_scale_id_fkey" FOREIGN KEY ("band_scale_id") REFERENCES "band_scales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_sections" ADD CONSTRAINT "exam_sections_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_groups" ADD CONSTRAINT "question_groups_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "exam_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "question_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_keys" ADD CONSTRAINT "question_keys_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Ràng buộc không biểu diễn được trong schema.prisma (database-design.md §6)
ALTER TABLE "exams" ADD CONSTRAINT "exams_skill_check" CHECK ("skill" IN ('reading', 'writing'));
ALTER TABLE "exams" ADD CONSTRAINT "exams_status_check" CHECK ("status" IN ('draft', 'published'));
ALTER TABLE "exam_sections" ADD CONSTRAINT "exam_sections_kind_check" CHECK ("kind" IN ('reading_passage', 'writing_task'));
ALTER TABLE "questions" ADD CONSTRAINT "questions_type_check" CHECK ("type" IN ('mcq_single', 'tfng', 'gap_fill', 'matching_heading', 'essay'));
ALTER TABLE "questions" ADD CONSTRAINT "questions_content_object_check" CHECK (jsonb_typeof("content") = 'object');
