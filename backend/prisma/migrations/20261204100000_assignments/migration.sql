CREATE TABLE "assignments" (
    "id" UUID NOT NULL,
    "org_id" UUID NOT NULL,
    "class_id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "assigned_by" UUID NOT NULL,
    "opens_at" TIMESTAMPTZ(6) NOT NULL,
    "due_at" TIMESTAMPTZ(6) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "assignments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "assignments_window_check" CHECK ("due_at" > "opens_at"),
    CONSTRAINT "assignments_duration_check" CHECK ("duration_minutes" > 0),
    CONSTRAINT "assignments_status_check" CHECK ("status" IN ('active', 'cancelled')),
    CONSTRAINT "assignments_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "assignments_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "assignments_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "assignments_class_id_due_at_idx" ON "assignments"("class_id", "due_at");
CREATE INDEX "assignments_exam_id_idx" ON "assignments"("exam_id");
