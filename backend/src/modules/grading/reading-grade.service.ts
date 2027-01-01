import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { errors } from "../../shared/http/errors.js";
import { findAssignmentExam } from "../assignment/assignment.attempt-port.js";
import type { ReadingGraderPort } from "../attempt/attempt.ports.js";
import { loadLockedReadingGradingExam } from "../exam/exam.reading-grading.port.js";
import { loadPinnedReadingBandScale } from "./band-scale.port.js";
import { scoreReading, type ReadingQuestionSnapshot } from "./reading-scorer.js";

const keyChoice = z.object({ correct: z.string().min(1) });
const keyGap = z.object({ accepted: z.array(z.string()).min(1) });
const gapSettings = z.object({ max_words: z.number().int().positive() });
const storedChoice = z.object({ choice: z.string().nullable() });
const storedText = z.object({ text: z.string().nullable() });

function unavailable(reason: "READING_CONFIG_UNAVAILABLE" | "INVALID_READING_SNAPSHOT") {
  // The stable internal reason stays off the wire (API-30's existing 503).
  const error = errors.serviceUnavailable("Chức năng chấm Reading chưa sẵn sàng.");
  return Object.assign(error, { cause: reason });
}

type QuestionRow = NonNullable<Awaited<ReturnType<typeof loadLockedReadingGradingExam>>>["questions"][number];

function questionSnapshot({ id, type, content, key }: QuestionRow): ReadingQuestionSnapshot {
  if (type === "mcq_single" || type === "tfng") {
    const parsed = keyChoice.safeParse(key?.answer);
    if (parsed.success) return { id, type, correct: parsed.data.correct };
  }
  if (type === "gap_fill") {
    const accepted = keyGap.safeParse(key?.answer);
    const settings = gapSettings.safeParse(content);
    if (accepted.success && settings.success) {
      return { id, type, accepted: accepted.data.accepted, maxWords: settings.data.max_words };
    }
  }
  throw unavailable("INVALID_READING_SNAPSHOT");
}

function answerValue(question: ReadingQuestionSnapshot, response: Prisma.JsonValue) {
  if (question.type === "gap_fill") {
    const parsed = storedText.safeParse(response);
    if (parsed.success) return parsed.data.text;
  } else {
    const parsed = storedChoice.safeParse(response);
    if (parsed.success) return parsed.data.choice;
  }
  throw unavailable("INVALID_READING_SNAPSHOT");
}

/**
 * H2/T-030: Spec 008 data-model.md (Attempt.status/raw_score/max_score/band/result_status
 * and AttemptAnswer.is_correct/score). Cluster A holds the attempt lock, freezes the
 * submitted answers and owns this transaction for both API-30 and auto-close.
 */
// AC: AC1-US-GRD-01, AC2-US-GRD-01
export const readingGrader: ReadingGraderPort = {
  async gradeSubmittedReading({ attemptId, orgId, examId }, tx) {
    const attempt = await tx.attempt.findFirst({
      where: { id: attemptId, orgId, status: "submitted" },
      select: { assignmentId: true, resultStatus: true, rawScore: true, maxScore: true, band: true },
    });
    if (!attempt) throw errors.notFound();
    const assignment = await findAssignmentExam(attempt.assignmentId, tx);
    if (!assignment || assignment.orgId !== orgId || assignment.examId !== examId) throw errors.notFound();

    if (attempt.resultStatus === "graded") {
      if (attempt.rawScore === null || attempt.maxScore === null || attempt.band === null) {
        throw unavailable("INVALID_READING_SNAPSHOT");
      }
      return { rawCorrect: attempt.rawScore, totalQuestions: attempt.maxScore, band: Number(attempt.band) };
    }

    const exam = await loadLockedReadingGradingExam(orgId, examId, tx);
    if (!exam) throw unavailable("READING_CONFIG_UNAVAILABLE");
    const scale = await loadPinnedReadingBandScale(orgId, exam.questions.length, exam.bandScaleId, tx);
    if (!scale) throw unavailable("READING_CONFIG_UNAVAILABLE");

    const questions = exam.questions.map(questionSnapshot);
    const byId = new Map(questions.map((question) => [question.id, question]));
    // H1 explicitly gives GradingManagement ownership of the answer score projection.
    const stored = await tx.attemptAnswer.findMany({ where: { attemptId }, select: { questionId: true, response: true } });
    const answers = stored.map(({ questionId, response }) => {
      const question = byId.get(questionId);
      if (!question) throw unavailable("INVALID_READING_SNAPSHOT");
      return { questionId, value: answerValue(question, response) };
    });

    let grade: ReturnType<typeof scoreReading>;
    try {
      grade = scoreReading(questions, answers, scale);
    } catch (error) {
      if (error instanceof Error && (error.message === "READING_CONFIG_UNAVAILABLE" || error.message === "INVALID_READING_SNAPSHOT")) {
        throw unavailable(error.message);
      }
      throw error;
    }

    // Unanswered questions count as incorrect, but never create client answer/timing rows for them.
    const present = new Set(stored.map(({ questionId }) => questionId));
    for (const isCorrect of [false, true]) {
      const ids = grade.questions.filter((q) => q.isCorrect === isCorrect && present.has(q.questionId)).map((q) => q.questionId);
      if (!ids.length) continue;
      const written = await tx.attemptAnswer.updateMany({
        where: { attemptId, questionId: { in: ids } },
        data: { isCorrect, score: isCorrect ? 1 : 0 },
      });
      if (written.count !== ids.length) throw unavailable("INVALID_READING_SNAPSHOT");
    }
    await tx.attempt.update({
      where: { id: attemptId, orgId, status: "submitted", resultStatus: "pending" },
      data: { rawScore: grade.rawScore, maxScore: grade.maxScore, band: grade.band, resultStatus: "graded" },
    });
    return { rawCorrect: grade.rawScore, totalQuestions: grade.maxScore, band: grade.band };
  },
};
