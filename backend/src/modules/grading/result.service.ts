import { Prisma } from "@prisma/client";
import { z } from "zod";
import type { AuthUser } from "../auth/auth.types.js";
import { loadStudentAssignmentAccess } from "../assignment/assignment.attempt-port.js";
import { loadOwnedResultAttempt, loadReviewAnswerRows } from "../attempt/grading-result.port.js";
import type { AttemptClock } from "../attempt/attempt.clock.js";
import { storedToWire } from "../attempt/attempt.answers.js";
import { loadReleasedReadingQuestions, loadResultExamMeta } from "../exam/exam.result.port.js";
import type { QuestionSpec } from "../exam/exam.student-view.js";
import { prisma } from "../../shared/db/prisma.js";
import { errors } from "../../shared/http/errors.js";

const GRACE_MS = 30_000;
const CRITERIA = ["TR", "CC", "LR", "GRA"] as const;
const choiceKey = z.object({ correct: z.string().min(1) });
const gapKey = z.object({ accepted: z.array(z.string().min(1)).min(1) });
const mcqContent = z.object({ options: z.array(z.object({ id: z.string().uuid(), key: z.string().min(1), text: z.string() })) });
const tfngContent = z.object({ variant: z.enum(["TFNG", "YNNG"]).nullable().optional() });
const gapContent = z.object({ max_words: z.number().int().positive() });

type Tx = Prisma.TransactionClient;

function unavailable() { return errors.serviceUnavailable("Dữ liệu kết quả chưa sẵn sàng."); }

function computeElapsedMinutes(startedAt: Date, submittedAt: Date | null): number | null {
  if (!submittedAt) return null;
  const elapsedMs = Math.max(0, submittedAt.getTime() - startedAt.getTime());
  return Math.max(1, Math.round(elapsedMs / 60_000));
}

async function authorizedAttempt(user: AuthUser, attemptId: string, tx: Tx) {
  const attempt = await loadOwnedResultAttempt(user, attemptId, tx);
  if (!attempt) throw errors.notFound();
  const assignment = await loadStudentAssignmentAccess(user, attempt.assignmentId, tx);
  if (!assignment) throw errors.notFound();
  if (attempt.status !== "submitted") throw errors.attemptNotSubmitted();
  const exam = await loadResultExamMeta(user.orgId, assignment.examId, tx);
  if (!exam) throw errors.notFound();
  return { attempt, assignment, skill: exam.skill, examTitle: exam.title };
}

/** API-35: allowlist only the aggregate Reading result or published Writing rubric. */
export function getStudentResult(user: AuthUser, attemptId: string) {
  return prisma.$transaction(async (tx) => {
    const { attempt, assignment, skill, examTitle } = await authorizedAttempt(user, attemptId, tx);
    if (skill === "reading") {
      if (attempt.resultStatus !== "graded" || attempt.rawScore === null || attempt.maxScore === null || attempt.band === null ||
          attempt.maxScore < 1 || attempt.rawScore < 0 || attempt.rawScore > attempt.maxScore) throw unavailable();
      return {
        attemptId,
        skill: "READING" as const,
        status: "GRADED" as const,
        rawCorrect: attempt.rawScore,
        totalQuestions: attempt.maxScore,
        band: Number(attempt.band),
        examTitle,
        className: assignment.className,
        targetBand: assignment.targetBand,
        submittedAt: attempt.submittedAt ? attempt.submittedAt.toISOString() : null,
        elapsedMinutes: computeElapsedMinutes(attempt.startedAt, attempt.submittedAt),
        reviewAvailableAt: new Date(assignment.dueAt.getTime() + GRACE_MS).toISOString(),
      };
    }
    if (attempt.resultStatus !== "graded") return { attemptId, skill: "WRITING" as const, status: "SUBMITTED" as const };
    const grade = await tx.grade.findFirst({
      where: { attemptId, status: "published" },
      select: { overallBand: true, publishedAt: true, items: { select: { criterion: true, band: true, comment: true } } },
    });
    if (!grade || !grade.publishedAt || grade.overallBand === null || attempt.band === null || grade.items.length !== 4) throw unavailable();
    const criteria = CRITERIA.map((criterion) => {
      const item = grade.items.find((candidate) => candidate.criterion === criterion);
      if (!item || item.band === null) throw unavailable();
      return { criterion, score: Number(item.band), comment: item.comment ?? "" };
    });
    return {
      attemptId,
      skill: "WRITING" as const,
      status: "GRADED" as const,
      band: Number(grade.overallBand),
      publishedCriteria: criteria,
      examTitle,
      className: assignment.className,
      targetBand: assignment.targetBand,
      submittedAt: attempt.submittedAt ? attempt.submittedAt.toISOString() : null,
      elapsedMinutes: computeElapsedMinutes(attempt.startedAt, attempt.submittedAt),
    };
  });
}

type ReleasedQuestion = NonNullable<Awaited<ReturnType<typeof loadReleasedReadingQuestions>>>["questions"][number];

/** API-36 v1.2: dạng hiển thị của một đáp án wire, để giao diện không in UUID của lựa chọn (FR-GRD-06). */
function displayLabel(question: ReleasedQuestion, answer: string | null): string | null {
  if (!answer?.trim()) return null;
  if (question.type === "mcq_single") {
    const option = mcqContent.parse(question.content).options.find(({ id }) => id === answer);
    return option ? `${option.key}. ${option.text}` : null;
  }
  return question.type === "tfng" ? answer.replaceAll("_", " ") : answer;
}

function reviewQuestionSpec(question: ReleasedQuestion): { spec: QuestionSpec; correctAnswers: string[] } {
  if (question.type === "mcq_single") {
    const content = mcqContent.safeParse(question.content);
    const key = choiceKey.safeParse(question.key?.answer);
    if (!content.success || !key.success) throw unavailable();
    const option = content.data.options.find(({ key: choice }) => choice === key.data.correct);
    if (!option) throw unavailable();
    return { spec: { kind: "mcq", options: content.data.options }, correctAnswers: [option.id] };
  }
  if (question.type === "tfng") {
    const content = tfngContent.safeParse(question.content);
    const key = choiceKey.safeParse(question.key?.answer);
    if (!content.success || !key.success) throw unavailable();
    const variant = content.data.variant ?? "TFNG";
    return { spec: { kind: "tfng", variant }, correctAnswers: [key.data.correct] };
  }
  if (question.type === "gap_fill") {
    const content = gapContent.safeParse(question.content);
    const key = gapKey.safeParse(question.key?.answer);
    if (!content.success || !key.success) throw unavailable();
    return { spec: { kind: "gap_fill", wordLimit: content.data.max_words }, correctAnswers: key.data.accepted };
  }
  throw unavailable();
}

/** API-36: check owner, submitted Reading and fresh DB time before reading any key or per-question correctness. */
export function getReadingReview(user: AuthUser, attemptId: string, clock: AttemptClock) {
  return prisma.$transaction(async (tx) => {
    const { attempt, assignment, skill } = await authorizedAttempt(user, attemptId, tx);
    if (skill !== "reading") throw errors.wrongExamSkill();
    const now = await clock.now(tx);
    if (now.getTime() <= assignment.dueAt.getTime() + GRACE_MS) throw errors.reviewNotAvailable();
    if (attempt.resultStatus !== "graded" || attempt.maxScore === null) throw unavailable();

    const exam = await loadReleasedReadingQuestions(user.orgId, assignment.examId, tx);
    if (!exam || exam.questions.length !== attempt.maxScore) throw unavailable();
    const answers = await loadReviewAnswerRows(attemptId, tx);
    const byId = new Map(answers.map((answer) => [answer.questionId, answer]));
    if (answers.some((answer) => !exam.questions.some((question) => question.id === answer.questionId))) throw unavailable();
    const questions = exam.questions.map((question) => {
      const { spec, correctAnswers } = reviewQuestionSpec(question);
      const answer = byId.get(question.id);
      if (answer && answer.isCorrect === null) throw unavailable();
      const studentAnswer = answer ? storedToWire(spec, answer.response) : null;
      return { questionId: question.id, number: question.number, studentAnswer, correctAnswers,
        studentAnswerLabel: displayLabel(question, studentAnswer),
        correctAnswerLabels: correctAnswers.map((value) => displayLabel(question, value) ?? value),
        correct: answer?.isCorrect === true };
    });
    return { attemptId, questions };
  });
}
