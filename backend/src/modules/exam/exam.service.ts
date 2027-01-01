import { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";
import { prisma } from "../../shared/db/prisma.js";
import { type ErrorDetail, errors } from "../../shared/http/errors.js";
import { buildReadingRows, findDisabledTypes, findTreeErrors, indexNodes } from "./exam.draft.js";
import { toExamSummary, toTeacherExam } from "./exam.mapper.js";
import { loadOwnedExam, lockOwnedExam, ownedExamWhere } from "./exam.policy.js";
import { findPublishErrors } from "./exam.publish.js";
import {
  type CreateExamInput,
  DEFAULT_MIN_WORDS,
  type DraftReading,
  type DraftWriting,
  type SaveExamDraftInput,
} from "./exam.schema.js";

const TX_OPTIONS = { timeout: 15_000 }; // cây đề tối đa 4 MiB

const invalidDraft = (details: ErrorDetail[]) => errors.validation(details, "INVALID_DRAFT");

/** API-18: đề Nháp. Writing có sẵn 1 section, 1 group, 1 câu essay với ID ổn định (API contract v1.1 §7.1). */
// AC: AC1-US-EXM-04
export async function createExam(user: AuthUser, input: CreateExamInput, tx: Prisma.TransactionClient) {
  const exam = await tx.exam.create({
    data: { orgId: user.orgId, ownerId: user.id, title: input.title, skill: input.skill.toLowerCase() },
  });
  if (input.skill === "WRITING") {
    const section = await tx.examSection.create({
      data: { examId: exam.id, kind: "writing_task", position: 1 },
    });
    const group = await tx.questionGroup.create({ data: { sectionId: section.id, position: 1 } });
    await tx.question.create({
      data: {
        examId: exam.id,
        groupId: group.id,
        position: 1,
        number: 1,
        type: "essay",
        content: { min_words: DEFAULT_MIN_WORDS },
      },
    });
  }
  return toTeacherExam(await loadOwnedExam(user, exam.id, tx));
}

/** API-19: chỉ summary, không đọc nội dung hay đáp án. */
export async function listExams(
  user: AuthUser,
  opts: { page: number; pageSize: number; status?: "DRAFT" | "PUBLISHED" },
) {
  const where: Prisma.ExamWhereInput = {
    ...ownedExamWhere(user),
    ...(opts.status ? { status: opts.status.toLowerCase() } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.exam.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    }),
    prisma.exam.count({ where }),
  ]);
  return { items: rows.map(toExamSummary), total };
}

/** API-20: Prisma đọc cây bằng nhiều truy vấn, nên cần một snapshot để không lẫn với lần lưu nháp song song. */
export async function getExam(user: AuthUser, examId: string) {
  const exam = await prisma.$transaction((tx) => loadOwnedExam(user, examId, tx), {
    isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
  });
  return toTeacherExam(exam);
}

/** ID do client sinh không được là node của đề khác. Gọi sau khi đã xóa cây cũ của chính đề này. */
async function assertIdsAvailable(draft: DraftReading, tx: Prisma.TransactionClient) {
  const { passages, groups, questions } = indexNodes(draft);
  const query = (nodes: Array<{ id: string }>) => ({
    where: { id: { in: nodes.map((n) => n.id) } },
    select: { id: true },
  });
  const taken = [
    { nodes: passages, rows: await tx.examSection.findMany(query(passages)) },
    { nodes: groups, rows: await tx.questionGroup.findMany(query(groups)) },
    { nodes: questions, rows: await tx.question.findMany(query(questions)) },
  ];
  const details = taken.flatMap(({ nodes, rows }) => {
    const ids = new Set(rows.map((r) => r.id));
    return nodes
      .filter((n) => ids.has(n.id))
      .map((n) => ({ path: `${n.path}/id`, code: "INVALID", message: "ID không thuộc đề này." }));
  });
  if (details.length > 0) throw invalidDraft(details);
}

// AC: AC1-US-EXM-01
async function replaceReading(examId: string, draft: DraftReading, tx: Prisma.TransactionClient) {
  const disabled = findDisabledTypes(draft);
  if (disabled.length > 0) throw errors.validation(disabled, "QUESTION_TYPE_DISABLED");
  const treeErrors = findTreeErrors(draft);
  if (treeErrors.length > 0) throw invalidDraft(treeErrors);

  // Đề chưa giao nên chưa có câu trả lời nào tham chiếu; thay cả cây, giữ nguyên ID client gửi.
  await tx.examSection.deleteMany({ where: { examId } });
  await assertIdsAvailable(draft, tx);
  const rows = buildReadingRows(examId, draft);
  await tx.examSection.createMany({ data: rows.sections });
  await tx.questionGroup.createMany({ data: rows.groups });
  await tx.question.createMany({ data: rows.questions });
  await tx.questionKey.createMany({ data: rows.keys });
}

async function updateWriting(examId: string, draft: DraftWriting, tx: Prisma.TransactionClient) {
  await tx.examSection.updateMany({ where: { examId }, data: { body: draft.prompt } });
  await tx.question.updateMany({ where: { examId }, data: { content: { min_words: draft.minWords } } });
}

/** API-21: lưu cả cây nháp; đề đã xuất bản nhưng chưa giao quay về Nháp; đề đã giao → 409 EXAM_LOCKED. */
// AC: AC2-US-EXM-05, AC3-US-EXM-05, AC5-US-EXM-05
export async function saveDraft(user: AuthUser, examId: string, input: SaveExamDraftInput) {
  try {
    return await prisma.$transaction(async (tx) => {
      const { exam } = await lockOwnedExam(user, examId, tx);
      if (exam.lockedAt) throw errors.examLocked();

      const isReadingDraft = "passages" in input;
      if (isReadingDraft !== (exam.skill === "reading")) {
        const path = isReadingDraft ? "/passages" : "/prompt";
        throw invalidDraft([{ path, code: "INVALID", message: "Nội dung không khớp kỹ năng của đề." }]);
      }
      if (isReadingDraft) await replaceReading(examId, input, tx);
      else await updateWriting(examId, input, tx);

      await tx.exam.update({ where: { id: examId }, data: { status: "draft", publishedAt: null } });
      return toTeacherExam(await loadOwnedExam(user, examId, tx));
    }, TX_OPTIONS);
  } catch (err) {
    // Hai đề cùng lưu một ID mới song song: khóa chính chặn đề thứ hai.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw invalidDraft([{ path: "/passages", code: "INVALID", message: "ID không thuộc đề này." }]);
    }
    throw err;
  }
}

/** API-22: chỉ xuất bản khi toàn đề hợp lệ; gọi lại trên đề đã xuất bản trả 200 như cũ. */
// AC: AC1-US-EXM-05, AC4-US-EXM-05, AC2-US-EXM-04
export async function publishExam(user: AuthUser, examId: string) {
  return prisma.$transaction(async (tx) => {
    const { exam, now } = await lockOwnedExam(user, examId, tx);
    const dto = toTeacherExam(exam);
    if (exam.status === "published") return dto;

    const details = findPublishErrors(dto);
    if (details.length > 0) throw errors.validation(details, "EXAM_INVALID");
    await tx.exam.update({ where: { id: examId }, data: { status: "published", publishedAt: now } });
    return { ...dto, status: "PUBLISHED" as const };
  }, TX_OPTIONS);
}

/** API-23: chỉ đổi tiêu đề, dùng được cả khi đề đã khóa; không đổi status hay nội dung. */
// AC: AC3-US-EXM-05
export async function updateTitle(user: AuthUser, examId: string, title: string) {
  return prisma.$transaction(async (tx) => {
    const { exam } = await lockOwnedExam(user, examId, tx);
    await tx.exam.update({ where: { id: examId }, data: { title } });
    return toTeacherExam({ ...exam, title });
  }, TX_OPTIONS);
}
