import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ACADEMIC_READING_13, ACADEMIC_READING_40, DEFAULT_BAND_SCALES } from "../../../../prisma/band-scales.js";
import { buildReadingRows, findTreeErrors } from "../exam.draft.js";
import type { TeacherExam } from "../exam.mapper.js";
import { findPublishErrors } from "../exam.publish.js";
import { draftReadingSchema } from "../exam.schema.js";

const tfng = () => ({ id: randomUUID(), type: "TRUE_FALSE_NOT_GIVEN" as const });
const group = (...questions: object[]) => ({ id: randomUUID(), questions });
const draft = (...passages: object[][]) =>
  draftReadingSchema.parse({ passages: passages.map((groups) => ({ id: randomUUID(), groups })) });

type ReadingExam = Extract<TeacherExam, { skill: "READING" }>;
type Question = ReadingExam["passages"][number]["groups"][number]["questions"][number];

function examWith(questions: Question[], sharedContent?: string): TeacherExam {
  const groups = [{ id: "g", instructions: "Do", questions, ...(sharedContent ? { sharedContent } : {}) }];
  return {
    examId: "e",
    title: "Đề",
    skill: "READING",
    status: "DRAFT",
    contentLocked: false,
    passages: [{ id: "p", title: "P", content: "Text", groups }],
  };
}

const gap = (over: object = {}) =>
  ({
    id: "q1",
    number: 1,
    type: "GAP_FILL",
    content: "The ___ bridge",
    wordLimit: 1,
    acceptedAnswers: ["old"],
    ...over,
  }) as Question;

const paths = (exam: TeacherExam) => findPublishErrors(exam).map((d) => d.path);

describe("[FR-EXM-04] findPublishErrors", () => {
  const q = "/passages/0/groups/0/questions/0";

  it("[TC-010][AC1-US-EXM-05] accepts a complete question and marks a missing answer", () => {
    expect(paths(examWith([gap()]))).toEqual([]);
    expect(paths(examWith([gap({ acceptedAnswers: [] })]))).toEqual([`${q}/acceptedAnswers`]);
  });

  it("[TC-126][AC1-US-EXM-05] applies the word limit at its boundary, ignoring extra whitespace", () => {
    expect(paths(examWith([gap({ wordLimit: 2, acceptedAnswers: ["  the   old "] })]))).toEqual([]);
    expect(paths(examWith([gap({ wordLimit: 2, acceptedAnswers: ["the old one"] })]))).toEqual([
      `${q}/acceptedAnswers/0`,
    ]);
  });

  it("[TC-124][AC1-US-EXM-05] counts a long underscore run as one blank and rejects a blank given in both places", () => {
    expect(paths(examWith([gap({ content: "The ________ bridge" })]))).toEqual([]);
    expect(paths(examWith([gap()], "{{q:q1}}"))).toEqual([`${q}/content`]);
  });
});

describe("[FR-EXM-05] buildReadingRows", () => {
  it("[TC-120][AC1-US-EXM-03] numbers questions 1..N across passages and restarts positions per parent", () => {
    const rows = buildReadingRows("e", draft([group(tfng(), tfng()), group()], [group(tfng())]));
    expect(rows.sections.map((r) => r.position)).toEqual([1, 2]);
    expect(rows.groups.map((r) => r.position)).toEqual([1, 2, 1]);
    expect(rows.questions.map((r) => [r.position, r.number])).toEqual([
      [1, 1],
      [2, 2],
      [1, 3],
    ]);
    expect(rows.keys).toEqual([]);
  });

  it("detects the same question placed in two groups", () => {
    const question = tfng();
    expect(findTreeErrors(draft([group(question)], [group(question)])).map((d) => d.path)).toEqual([
      "/passages/1/groups/0/questions/0/id",
    ]);
  });
});

describe("[FR-GRD-01] Academic Reading band scale seed", () => {
  it.each(DEFAULT_BAND_SCALES)(
    "$code maps every raw score 0..$totalQuestions to exactly one valid band that never decreases",
    ({ mapping, totalQuestions }) => {
      const bands = Array.from({ length: totalQuestions + 1 }, (_, raw) => {
        const rows = mapping.filter((m) => m.min <= raw && raw <= m.max);
        expect(rows, `raw score ${raw}`).toHaveLength(1);
        return rows[0].band;
      });
      expect(bands).toHaveLength(totalQuestions + 1);
      expect(mapping.every((m) => m.min >= 0 && m.max <= totalQuestions)).toBe(true);
      expect(bands.every((b) => b >= 0 && b <= 9 && Number.isInteger(b * 2))).toBe(true);
      expect(bands).toEqual([...bands].sort((a, b) => a - b));
    },
  );

  it("uses unique ids, codes, and totalQuestions across default scales", () => {
    expect(new Set(DEFAULT_BAND_SCALES.map((s) => s.id)).size).toBe(DEFAULT_BAND_SCALES.length);
    expect(new Set(DEFAULT_BAND_SCALES.map((s) => s.code)).size).toBe(DEFAULT_BAND_SCALES.length);
    expect(new Set(DEFAULT_BAND_SCALES.map((s) => s.totalQuestions)).size).toBe(DEFAULT_BAND_SCALES.length);
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 1.5],
    [3, 2],
    [4, 2.5],
    [9, 3.5],
    [10, 4],
    [22, 5.5],
    [23, 6],
    [30, 7],
    [38, 8.5],
    [39, 9],
  ])("[TC-205][AC1-US-GRD-01] 40-question scale converts %d correct answers to band %d", (raw, band) => {
    expect(ACADEMIC_READING_40.mapping.find((m) => m.min <= raw && raw <= m.max)?.band).toBe(band);
  });

  it.each([
    [0, 0],
    [1, 2],
    [4, 4],
    [5, 5],
    [6, 5],
    [8, 6],
    [10, 7],
    [12, 8.5],
    [13, 9],
  ])("[TC-205][AC1-US-GRD-01] 13-question scale converts %d correct answers to band %d", (raw, band) => {
    expect(ACADEMIC_READING_13.mapping.find((m) => m.min <= raw && raw <= m.max)?.band).toBe(band);
  });
});
