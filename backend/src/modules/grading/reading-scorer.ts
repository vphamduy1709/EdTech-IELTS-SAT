/** Internal T-030 scorer. H0 will define the adapter and transaction boundary with Cluster A. */
export type ReadingQuestionSnapshot =
  | { id: string; type: "mcq_single" | "tfng"; correct: string }
  | { id: string; type: "gap_fill"; accepted: readonly string[]; maxWords: number };

export type ReadingAnswerSnapshot = { questionId: string; value: string | null };
export type ReadingBandScaleSnapshot = {
  id: string;
  totalQuestions: number;
  mapping: readonly { min: number; max: number; band: number }[];
};

export type ReadingScore = {
  rawScore: number;
  maxScore: number;
  band: number;
  bandScaleId: string;
  questions: { questionId: string; isCorrect: boolean; score: number }[];
};

function normalizedGap(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").replace(/[\u2018\u2019]/gu, "'").toLocaleLowerCase("en-US");
}

function validMapping(scale: ReadingBandScaleSnapshot): boolean {
  if (!scale.id || !Number.isSafeInteger(scale.totalQuestions) || scale.totalQuestions < 1) return false;
  let next = 0;
  for (const range of [...scale.mapping].sort((a, b) => a.min - b.min)) {
    if (!Number.isSafeInteger(range.min) || !Number.isSafeInteger(range.max) ||
        range.min !== next || range.max < range.min || range.max > scale.totalQuestions ||
        !Number.isInteger(range.band * 2) || range.band < 0 || range.band > 9) return false;
    next = range.max + 1;
  }
  return next === scale.totalQuestions + 1;
}

/** Grade frozen answers only; caller owns authorization, persistence and release guarding. */
// AC: AC1-US-GRD-01
export function scoreReading(
  questions: readonly ReadingQuestionSnapshot[],
  answers: readonly ReadingAnswerSnapshot[],
  scale: ReadingBandScaleSnapshot,
): ReadingScore {
  if (questions.length !== scale.totalQuestions || !validMapping(scale)) {
    throw new Error("READING_CONFIG_UNAVAILABLE");
  }
  const questionIds = new Set(questions.map((q) => q.id));
  const answerIds = new Set(answers.map((a) => a.questionId));
  if (questionIds.size !== questions.length || questions.some((q) => !q.id) ||
      answerIds.size !== answers.length || answers.some((a) => !questionIds.has(a.questionId))) {
    throw new Error("INVALID_READING_SNAPSHOT");
  }
  const answerById = new Map(answers.map((a) => [a.questionId, a.value]));
  const results = questions.map((question) => {
    const value = answerById.get(question.id);
    let isCorrect = false;
    if (question.type === "gap_fill") {
      if (!Number.isSafeInteger(question.maxWords) || question.maxWords < 1 || !question.accepted.length ||
          question.accepted.some((accepted) => !normalizedGap(accepted))) {
        throw new Error("INVALID_READING_SNAPSHOT");
      }
      if (value) {
        const normalized = normalizedGap(value);
        const wordCount = normalized ? normalized.split(" ").length : 0;
        isCorrect = wordCount > 0 && wordCount <= question.maxWords &&
          question.accepted.some((accepted) => normalizedGap(accepted) === normalized);
      }
    } else {
      if (!question.correct) throw new Error("INVALID_READING_SNAPSHOT");
      isCorrect = !!value && value === question.correct;
    }
    return { questionId: question.id, isCorrect, score: isCorrect ? 1 : 0 };
  });
  const rawScore = results.reduce((sum, result) => sum + result.score, 0);
  const range = scale.mapping.find((row) => row.min <= rawScore && rawScore <= row.max);
  if (!range) throw new Error("READING_CONFIG_UNAVAILABLE");
  return { rawScore, maxScore: questions.length, band: range.band, bandScaleId: scale.id, questions: results };
}
