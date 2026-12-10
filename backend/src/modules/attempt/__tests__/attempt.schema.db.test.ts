import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../../shared/db/prisma.js";
import { createUser, resetDb } from "../../../test/db.js";

/**
 * H1 (specs/006-attempt-engine T001–T005): ràng buộc DB của attempts, attempt_answers, grades, grade_items
 * theo database-design.md §7–8. Kiểm trực tiếp trên PostgreSQL, không qua API.
 */

let ids: { orgId: string; teacherId: string; studentId: string; assignmentId: string; questionId: string };

beforeEach(async () => {
  await resetDb();
  const teacher = await createUser({ email: "teacher@demo.com", role: "teacher" });
  const student = await createUser({ email: "student@demo.com", role: "student" });
  const org = await prisma.organization.findFirstOrThrow();
  const cls = await prisma.class.create({
    data: { orgId: org.id, ownerId: teacher.id, name: "Lớp", joinCode: "ABC123" },
  });
  const exam = await prisma.exam.create({
    data: { orgId: org.id, ownerId: teacher.id, title: "Đề", skill: "writing", status: "published" },
  });
  const section = await prisma.examSection.create({ data: { examId: exam.id, kind: "writing_task", position: 1 } });
  const group = await prisma.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
  const question = await prisma.question.create({
    data: { examId: exam.id, groupId: group.id, position: 1, number: 1, type: "essay", content: { min_words: 250 } },
  });
  const assignment = await prisma.assignment.create({
    data: {
      orgId: org.id, classId: cls.id, examId: exam.id, assignedBy: teacher.id,
      opensAt: new Date("2026-12-10T10:00:00Z"), dueAt: new Date("2026-12-10T12:00:00Z"), durationMinutes: 40,
    },
  });
  ids = { orgId: org.id, teacherId: teacher.id, studentId: student.id, assignmentId: assignment.id, questionId: question.id };
});

const STARTED = new Date("2026-12-10T10:00:00Z");
const ENDS = new Date("2026-12-10T10:40:00Z");

function attemptData(extra: Partial<Prisma.AttemptUncheckedCreateInput> = {}): Prisma.AttemptUncheckedCreateInput {
  return {
    orgId: ids.orgId, assignmentId: ids.assignmentId, studentId: ids.studentId,
    startedAt: STARTED, endsAt: ENDS, ...extra,
  };
}

async function expectRejected(op: Promise<unknown>, constraint: string) {
  await expect(op).rejects.toThrow(constraint);
}

describe("H1 migration — attempts", () => {
  it("mặc định in_progress, result_status pending", async () => {
    const attempt = await prisma.attempt.create({ data: attemptData() });
    expect(attempt).toMatchObject({ status: "in_progress", resultStatus: "pending", submittedAt: null, submitSource: null });
  });

  it("mỗi học sinh chỉ có 1 attempt cho mỗi assignment (BR-ASG-03)", async () => {
    await prisma.attempt.create({ data: attemptData() });
    await expect(prisma.attempt.create({ data: attemptData() })).rejects.toMatchObject({ code: "P2002" });
  });

  it("từ chối ends_at trước started_at", async () => {
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ endsAt: new Date("2026-12-10T09:59:59Z") }) }),
      "attempts_ends_after_start_check",
    );
  });

  it("đã nộp phải có submitted_at và submit_source; đang làm thì không có", async () => {
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ status: "submitted", submitSource: "manual" }) }),
      "attempts_submission_state_check",
    );
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ submittedAt: ENDS }) }),
      "attempts_submission_state_check",
    );
    const ok = await prisma.attempt.create({
      data: attemptData({ status: "submitted", submitSource: "server_close", submittedAt: ENDS, resultStatus: "graded" }),
    });
    expect(ok.submitSource).toBe("server_close");
  });

  it("từ chối enum lạ và band không theo bước 0,5", async () => {
    await expectRejected(prisma.attempt.create({ data: attemptData({ status: "open" }) }), "attempts_status_check");
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ band: new Prisma.Decimal("6.3") }) }),
      "attempts_band_check",
    );
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ rawScore: 5, maxScore: 4 }) }),
      "attempts_score_check",
    );
  });

  it("chưa nộp thì chưa thể graded", async () => {
    await expectRejected(
      prisma.attempt.create({ data: attemptData({ resultStatus: "graded" }) }),
      "attempts_graded_after_submit_check",
    );
  });

  it("có partial index ends_at cho attempt đang làm (job tự đóng bài)", async () => {
    const rows = await prisma.$queryRaw<Array<{ indexdef: string }>>`
      SELECT indexdef FROM pg_indexes WHERE indexname = 'attempts_ends_at_in_progress_idx'`;
    expect(rows[0]?.indexdef).toContain("WHERE (status = 'in_progress'::text)");
  });
});

describe("H1 migration — attempt_answers", () => {
  it("PK (attempt_id, question_id), response phải là object, client_seq >= 1", async () => {
    const attempt = await prisma.attempt.create({ data: attemptData() });
    const answer = (extra: Partial<Prisma.AttemptAnswerUncheckedCreateInput> = {}) => ({
      attemptId: attempt.id, questionId: ids.questionId, response: { text: "Essay", word_count: 1 },
      clientTs: STARTED, clientSeq: 1, serverUpdatedAt: STARTED, ...extra,
    });
    await prisma.attemptAnswer.create({ data: answer() });
    await expect(prisma.attemptAnswer.create({ data: answer() })).rejects.toMatchObject({ code: "P2002" });
    await prisma.attemptAnswer.deleteMany();
    await expectRejected(prisma.attemptAnswer.create({ data: answer({ response: ["x"] }) }), "attempt_answers_response_object_check");
    await expectRejected(prisma.attemptAnswer.create({ data: answer({ clientSeq: 0 }) }), "attempt_answers_client_seq_check");
  });
});

describe("H1 migration — grades, grade_items", () => {
  async function submittedAttempt() {
    return prisma.attempt.create({
      data: attemptData({ status: "submitted", submitSource: "manual", submittedAt: ENDS }),
    });
  }

  it("nháp cho phép thiếu band; công bố phải có overall_band và published_at", async () => {
    const attempt = await submittedAttempt();
    const base = { attemptId: attempt.id, questionId: ids.questionId, graderId: ids.teacherId };
    const draft = await prisma.grade.create({ data: { ...base, items: { create: [{ criterion: "TR" }] } } });
    expect(draft.overallBand).toBeNull();
    await expectRejected(
      prisma.grade.update({ where: { id: draft.id }, data: { status: "published", publishedAt: ENDS } }),
      "grades_publication_check",
    );
    await expectRejected(
      prisma.grade.update({ where: { id: draft.id }, data: { publishedAt: ENDS } }),
      "grades_publication_check",
    );
    const published = await prisma.grade.update({
      where: { id: draft.id },
      data: { status: "published", publishedAt: ENDS, overallBand: new Prisma.Decimal("6.5") },
    });
    expect(published.overallBand?.toString()).toBe("6.5");
    await expect(prisma.grade.create({ data: base })).rejects.toMatchObject({ code: "P2002" });
  });

  it("grade_items chỉ nhận TR/CC/LR/GRA và band 0–9 bước 0,5", async () => {
    const attempt = await submittedAttempt();
    const grade = await prisma.grade.create({
      data: { attemptId: attempt.id, questionId: ids.questionId, graderId: ids.teacherId },
    });
    await expectRejected(
      prisma.gradeItem.create({ data: { gradeId: grade.id, criterion: "TA" } }),
      "grade_items_criterion_check",
    );
    await expectRejected(
      prisma.gradeItem.create({ data: { gradeId: grade.id, criterion: "TR", band: new Prisma.Decimal("9.5") } }),
      "grade_items_band_check",
    );
    await expectRejected(
      prisma.gradeItem.create({ data: { gradeId: grade.id, criterion: "CC", aiBand: new Prisma.Decimal("5.2") } }),
      "grade_items_ai_band_check",
    );
    await prisma.gradeItem.create({ data: { gradeId: grade.id, criterion: "LR", band: new Prisma.Decimal("7.0") } });
  });

  it("không xóa được attempt khi đã có grade (ON DELETE RESTRICT)", async () => {
    const attempt = await submittedAttempt();
    await prisma.grade.create({ data: { attemptId: attempt.id, questionId: ids.questionId, graderId: ids.teacherId } });
    await expect(prisma.attempt.delete({ where: { id: attempt.id } })).rejects.toThrow();
  });
});
