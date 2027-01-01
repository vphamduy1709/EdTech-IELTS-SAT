import { describe, expect, it } from "vitest";
import { ACADEMIC_READING_13 } from "../../../../prisma/band-scales.js";
import { scoreReading, type ReadingQuestionSnapshot } from "../reading-scorer.js";

const scale = ACADEMIC_READING_13;
const questions: ReadingQuestionSnapshot[] = [
  { id: "q1", type: "mcq_single", correct: "B" },
  { id: "q2", type: "tfng", correct: "NOT_GIVEN" },
  { id: "q3", type: "tfng", correct: "YES" },
  { id: "q4", type: "gap_fill", accepted: ["the bridge", "bridge"], maxWords: 2 },
  ...Array.from({ length: 9 }, (_, i): ReadingQuestionSnapshot =>
    ({ id: `q${i + 5}`, type: "mcq_single", correct: "A" })),
];

describe("[FR-GRD-01] scoreReading", () => {
  const answers = [
    { questionId: "q1", value: "B" },
    { questionId: "q2", value: "NOT_GIVEN" },
    { questionId: "q3", value: "YES" },
    { questionId: "q4", value: "  THE   BRIDGE  " },
  ];

  it("[TC-025][AC1-US-GRD-01] scores MCQ and TFNG/YNNG from frozen answers", () => {
    const result = scoreReading(questions, answers, scale);
    expect(result).toMatchObject({ rawScore: 4, maxScore: 13, band: 4, bandScaleId: scale.id });
    expect(result.questions.slice(0, 3)).toEqual(["q1", "q2", "q3"].map((questionId) =>
      ({ questionId, isCorrect: true, score: 1 })));
    expect(result.questions.slice(4).every((row) => !row.isCorrect && row.score === 0)).toBe(true);
  });

  it("[TC-203][AC1-US-GRD-01] accepts a gap answer with different case and extra spaces", () => {
    expect(scoreReading(questions, answers, scale).questions[3]).toEqual({ questionId: "q4", isCorrect: true, score: 1 });
  });

  const gap: ReadingQuestionSnapshot = {
    id: "gap", type: "gap_fill", accepted: ["café's bridge"], maxWords: 2,
  };
  const singleScale = { id: "one", totalQuestions: 1, mapping: [
    { min: 0, max: 0, band: 0 }, { min: 1, max: 1, band: 1 },
  ] };

  it("[TC-203][AC1-US-GRD-01] normalizes NFC and curly apostrophes", () => {
    expect(scoreReading([gap], [{ questionId: "gap", value: "  CAFE\u0301’S   BRIDGE " }], singleScale).rawScore).toBe(1);
  });

  it("[TC-204][AC1-US-GRD-01] scores blank and over-limit answers as wrong", () => {
    expect(scoreReading([gap], [{ questionId: "gap", value: "" }], singleScale).rawScore).toBe(0);
    expect(scoreReading([gap], [], singleScale).rawScore).toBe(0);
    expect(scoreReading([gap], [{ questionId: "gap", value: "café's old bridge" }], singleScale).rawScore).toBe(0);
  });

  it("[TC-205][AC1-US-GRD-01] uses the exact pinned 13-question scale, including 10 correct → band 7", () => {
    const answers = questions.slice(0, 10).map((q) => ({
      questionId: q.id, value: q.type === "gap_fill" ? "bridge" : q.correct,
    }));
    expect(scoreReading(questions, answers, scale)).toMatchObject({ rawScore: 10, maxScore: 13, band: 7 });
  });

  it("rejects mismatched, missing, overlapping or incomplete band mappings", () => {
    expect(() => scoreReading(questions, [], { ...scale, totalQuestions: 40 })).toThrow("READING_CONFIG_UNAVAILABLE");
    expect(() => scoreReading(questions, [], { ...scale, mapping: scale.mapping.slice(1) })).toThrow("READING_CONFIG_UNAVAILABLE");
    expect(() => scoreReading(questions, [], { ...scale, mapping: [
      ...scale.mapping, { min: 10, max: 10, band: 7 },
    ] })).toThrow("READING_CONFIG_UNAVAILABLE");
  });

  it("rejects duplicate or unknown snapshot IDs", () => {
    expect(() => scoreReading(questions, [{ questionId: "q1", value: "B" },
      { questionId: "q1", value: "B" }], scale)).toThrow("INVALID_READING_SNAPSHOT");
    expect(() => scoreReading(questions, [{ questionId: "unknown", value: "B" }], scale))
      .toThrow("INVALID_READING_SNAPSHOT");
  });
});
