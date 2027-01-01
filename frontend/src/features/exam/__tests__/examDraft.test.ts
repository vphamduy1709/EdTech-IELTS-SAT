import { describe, expect, it } from "vitest";
import type { GapFillQuestion, MultipleChoiceQuestion, Passage, Question, TruthQuestion } from "../exam.types.ts";
import {
  changeType,
  changeVariant,
  countQuestions,
  countWords,
  duplicateQuestion,
  emptyQuestion,
  firstIssueId,
  hasData,
  issuesFromDetails,
  move,
  questionAfter,
  questionNumbers,
  toReadingDraft,
} from "../examDraft.ts";

const mcq = (id: string, patch: Partial<MultipleChoiceQuestion> = {}): MultipleChoiceQuestion => ({
  id, type: "MULTIPLE_CHOICE", content: "", options: [{ id: `${id}-a`, text: "" }, { id: `${id}-b`, text: "" }], correctOptionId: null, ...patch,
});
const tfng = (id: string, patch: Partial<TruthQuestion> = {}): TruthQuestion => ({
  id, type: "TRUE_FALSE_NOT_GIVEN", content: "", variant: "TFNG", correctValue: null, ...patch,
});
const gap = (id: string, patch: Partial<GapFillQuestion> = {}): GapFillQuestion => ({
  id, type: "GAP_FILL", content: "", wordLimit: null, acceptedAnswers: [], ...patch,
});
const passage = (id: string, groups: Question[][]): Passage => ({
  id, title: "", content: "", groups: groups.map((questions, i) => ({ id: `${id}-g${i}`, instructions: "", questions })),
});

describe("[FR-EXM-02] Question form follows the question type", () => {
  it("creates an empty form per type with 2 blank options for Multiple Choice", () => {
    const question = emptyQuestion("MULTIPLE_CHOICE");
    expect(question.type).toBe("MULTIPLE_CHOICE");
    expect(question.type === "MULTIPLE_CHOICE" && question.options).toHaveLength(2);
    expect(emptyQuestion("TRUE_FALSE_NOT_GIVEN")).toMatchObject({ variant: "TFNG", correctValue: null });
    expect(emptyQuestion("GAP_FILL")).toMatchObject({ wordLimit: null, acceptedAnswers: [] });
  });

  it("[TC-118][AC2-US-EXM-02] gives a new question the type of the previous one, including the TFNG/YNNG variant (BR-EXM-03)", () => {
    expect(questionAfter(undefined).type).toBe("MULTIPLE_CHOICE");
    expect(questionAfter(gap("q1")).type).toBe("GAP_FILL");
    const next = questionAfter(tfng("q1", { variant: "YNNG" }));
    expect(next).toMatchObject({ type: "TRUE_FALSE_NOT_GIVEN", variant: "YNNG", correctValue: null });
    expect(next.id).not.toBe("q1");
  });

  it("[TC-119][AC2-US-EXM-02] asks for confirmation only when the question already has data", () => {
    expect(hasData(mcq("q1"))).toBe(false);
    expect(hasData(mcq("q1", { content: "Stem" }))).toBe(true);
    expect(hasData(mcq("q1", { options: [{ id: "a", text: "Monday" }, { id: "b", text: "" }] }))).toBe(true);
    expect(hasData(mcq("q1", { options: null }))).toBe(false);
    expect(hasData(tfng("q1", { correctValue: "FALSE" }))).toBe(true);
    expect(hasData(gap("q1", { wordLimit: 2 }))).toBe(true);
    expect(hasData(gap("q1", { acceptedAnswers: ["bridge"] }))).toBe(true);
  });

  it("[TC-119][AC2-US-EXM-02] keeps the id and clears incompatible fields when the type changes", () => {
    const before = tfng("q6", { content: "Statement", correctValue: "FALSE" });
    const after = changeType(before, "GAP_FILL");
    expect(after).toEqual({ id: "q6", type: "GAP_FILL", content: "", wordLimit: null, acceptedAnswers: [] });
    expect(changeType(before, "TRUE_FALSE_NOT_GIVEN")).toBe(before);
  });

  it("maps the answer when switching TFNG and YNNG so it always belongs to the variant", () => {
    expect(changeVariant(tfng("q", { correctValue: "TRUE" }), "YNNG")).toMatchObject({ variant: "YNNG", correctValue: "YES" });
    expect(changeVariant(tfng("q", { variant: "YNNG", correctValue: "NO" }), "TFNG")).toMatchObject({ correctValue: "FALSE" });
    expect(changeVariant(tfng("q", { correctValue: "NOT_GIVEN" }), "YNNG")).toMatchObject({ correctValue: "NOT_GIVEN" });
    expect(changeVariant(tfng("q"), "YNNG")).toMatchObject({ correctValue: null });
    const same = tfng("q");
    expect(changeVariant(same, "TFNG")).toBe(same);
    const notTruth = gap("q");
    expect(changeVariant(notTruth, "YNNG")).toBe(notTruth);
  });

  it("duplicates a question with new ids and keeps the chosen answer", () => {
    const original = mcq("q1", { correctOptionId: "q1-b", number: 1 });
    const copy = duplicateQuestion(original);
    expect(copy.id).not.toBe("q1");
    expect(copy.type === "MULTIPLE_CHOICE" && copy.options?.map((o) => o.id)).not.toContain("q1-b");
    expect(copy.type === "MULTIPLE_CHOICE" && copy.correctOptionId).toBe(copy.type === "MULTIPLE_CHOICE" ? copy.options?.[1].id : null);
    const gapCopy = duplicateQuestion(gap("q2", { acceptedAnswers: ["bridge"] }));
    expect(gapCopy).toMatchObject({ type: "GAP_FILL", acceptedAnswers: ["bridge"] });
  });
});

describe("[FR-EXM-05] Continuous question numbering across the exam", () => {
  it("[TC-120][AC1-US-EXM-03] numbers questions 1..N over passages and groups and renumbers after reorder", () => {
    const passages = [passage("p1", [[mcq("a"), mcq("b")], [tfng("c")]]), passage("p2", [[gap("d")]])];
    expect([...questionNumbers(passages)]).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4]]);
    expect(countQuestions(passages)).toBe(4);
    const reordered = [passages[1], passages[0]];
    expect(questionNumbers(reordered).get("d")).toBe(1);
    expect(questionNumbers(reordered).get("c")).toBe(4);
  });

  it("moves items within bounds only", () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, -1)).toEqual([1, 3, 2]);
    const items = [1, 2];
    expect(move(items, 0, -1)).toBe(items);
    expect(move(items, 1, 1)).toBe(items);
  });

  it("builds the API-21 body without question numbers and keeps sharedContent", () => {
    const passages: Passage[] = [{
      id: "p1", title: "T", content: "Line 1\n\nLine 2",
      groups: [{ id: "g1", instructions: "Do it", sharedContent: "The {{q:q1}} opens", questions: [gap("q1", { number: 1 })] }],
    }];
    const body = toReadingDraft(passages);
    expect(body.passages[0].content).toBe("Line 1\n\nLine 2");
    expect(body.passages[0].groups[0]).toMatchObject({ sharedContent: "The {{q:q1}} opens" });
    expect(body.passages[0].groups[0].questions[0]).not.toHaveProperty("number");
    const noShared = toReadingDraft([passage("p2", [[mcq("x")]])]);
    expect(noShared.passages[0].groups[0]).not.toHaveProperty("sharedContent");
  });
});

describe("[FR-EXM-04] Publish errors point at the failing question", () => {
  const passages = [passage("p1", [[mcq("q1"), mcq("q2")], [gap("q3"), gap("q4")]])];

  it("[TC-010][AC1-US-EXM-05] maps JSON Pointer paths to the nearest passage, group or question and keeps their order", () => {
    const issues = issuesFromDetails(passages, {
      "passages/0/groups/1/questions/1/acceptedAnswers": "Câu 4: thiếu đáp án được chấp nhận.",
      "/passages/0/groups/1/questions/1/wordLimit": "Câu 4: thiếu giới hạn số từ.",
      "/passages/0/groups/0/instructions": "Nhóm câu thiếu hướng dẫn.",
      "/passages/0/title": "Passage thiếu tiêu đề.",
      "/passages": "Đề Reading cần 1–3 passage.",
      "/passages/5/title": "Ngoài cây hiện tại.",
    });
    expect(issues.q4).toEqual(["Câu 4: thiếu đáp án được chấp nhận.", "Câu 4: thiếu giới hạn số từ."]);
    expect(issues["p1-g0"]).toEqual(["Nhóm câu thiếu hướng dẫn."]);
    expect(issues.p1).toEqual(["Passage thiếu tiêu đề."]);
    expect(issues.exam).toEqual(["Đề Reading cần 1–3 passage.", "Ngoài cây hiện tại."]);
    expect(firstIssueId(issues)).toBe("q4");
  });

  it("has no scroll target when only exam-level errors exist", () => {
    expect(firstIssueId(issuesFromDetails(passages, { passages: "Đề Reading cần 1–3 passage." }))).toBeNull();
  });

  it("counts words like the server does", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  tax   reductions ")).toBe(2);
  });
});
