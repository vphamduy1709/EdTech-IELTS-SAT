import { describe, expect, it } from "vitest";
import { fromSafeExam, mockReadingModel, paragraphsOf, questionsOf } from "../examModel.ts";
import { draftsFromSnapshots, localDeadlineOf, submitSignatureOf } from "../live/liveSession.ts";
import type { LocalDraftRecord } from "../storage/localDraftStore.ts";
import { mergeRestored } from "../storage/useAutosave.ts";
import { ESSAY_ID, OPTION_B, Q_GAP, Q_MCQ, Q_TFNG, readingExamDto, writingExamDto } from "./liveFixtures.ts";

const timing = {
  attemptId: "attempt",
  startedAt: "2030-01-01T08:00:00.000Z",
  serverNow: "2030-01-01T08:20:00.000Z",
  endsAt: "2030-01-01T09:00:00.000Z",
  closeAt: "2030-01-01T09:00:30.000Z",
  anchorToken: "anchor",
};

function record(questionId: string, patch: Partial<LocalDraftRecord>): LocalDraftRecord {
  return {
    key: `o:u:a:${questionId}`, attemptKey: "o:u:a", questionId,
    answer: { kind: "reading", value: "A", markedForReview: false },
    clientId: "c", clientSeq: 1, anchorToken: "t", elapsedMs: 0, syncStatus: "pending", rejectCode: null, savedAt: 0,
    ...patch,
  };
}

describe("exam model from API-28 SafeExamDto (T-028)", () => {
  it("[TC-156][AC3-US-TAKE-01][FR-TAKE-02] maps Reading passages, question types and wire values without answer keys", () => {
    const exam = fromSafeExam(readingExamDto);
    if (exam.skill !== "reading") throw new Error("expected reading");
    expect(exam.passages[0].paragraphs).toEqual(["First paragraph about farms.", "Second paragraph about water."]);
    const [mcq, tfng, gap] = questionsOf(exam);
    expect(mcq).toMatchObject({ id: Q_MCQ, number: 1, type: "mcq" });
    expect(mcq.type === "mcq" && mcq.options[1]).toEqual({ value: OPTION_B, label: "To improve access to fresh food" });
    expect(tfng.type === "tfng" && tfng.options.map((option) => option.value)).toEqual(["TRUE", "FALSE", "NOT_GIVEN"]);
    expect(gap).toEqual({ id: Q_GAP, number: 3, prompt: "The farm used ___ irrigation.", type: "gap_fill" });
    expect(JSON.stringify(exam)).not.toMatch(/"(isCorrect|answerKey|correctAnswer|correct|answer)"\s*:/);
  });

  it("[TC-156][AC3-US-TAKE-01][FR-TAKE-02] numbers shared-content placeholders and maps YES/NO/NOT GIVEN", () => {
    const exam = fromSafeExam({
      ...readingExamDto,
      passages: [{
        ...readingExamDto.passages[0],
        title: "",
        groups: [{
          id: "g", instructions: "Complete the summary.", sharedContent: "Water came from {{q:" + Q_GAP.toUpperCase() + "}} and {{q:unknown}}.",
          questions: [
            { id: Q_GAP, number: 7, type: "GAP_FILL", content: "", wordLimit: 2 },
            { id: Q_TFNG, number: 8, type: "TRUE_FALSE_NOT_GIVEN", content: "Claim", variant: "YNNG" },
          ],
        }],
      }],
    });
    if (exam.skill !== "reading") throw new Error("expected reading");
    expect(exam.passages[0].groups[0].sharedContent).toBe("Water came from (7) ______ and ______.");
    const ynng = questionsOf(exam)[1];
    expect(ynng.type === "tfng" && ynng.options.map((option) => option.value)).toEqual(["YES", "NO", "NOT_GIVEN"]);
  });

  it("[TC-157][AC3-US-TAKE-01][FR-TAKE-03] maps a Writing task and splits the prompt into paragraphs", () => {
    expect(fromSafeExam(writingExamDto)).toEqual({
      skill: "writing",
      title: "Writing Task 2",
      prompt: ["Some people think universities should teach practical skills.", "Discuss both views and give your own opinion."],
      minWords: 250,
      essayQuestionId: ESSAY_ID,
    });
    expect(paragraphsOf("a\r\n\r\n  b \n\n\n")).toEqual(["a", "b"]);
  });

  it("keeps the mock exam on the same model so the T-022 room still works", () => {
    const [first] = questionsOf(mockReadingModel);
    expect(first.type === "mcq" && first.options.map((option) => option.value)).toEqual(["A", "B", "C", "D"]);
  });
});

describe("live session helpers (T-028)", () => {
  it("[TC-158][AC3-US-TAKE-01][NFR-TIME-01][FR-TAKE-04] converts server endsAt/serverNow to the browser's monotonic clock", () => {
    // Nhận phản hồi lúc performance.now() = 1000: còn 40 phút, ân hạn thêm 30 giây; thời lượng 60 phút.
    expect(localDeadlineOf(timing, 1000)).toEqual({ endsAt: 1000 + 40 * 60_000, closeAt: 1000 + 40 * 60_000 + 30_000, durationSeconds: 3600 });
  });

  it("[FR-TAKE-07] turns API-28 snapshots into drafts for Reading and Writing", () => {
    const snap = { clientTs: timing.serverNow, clientSeq: 1, serverUpdatedAt: timing.serverNow };
    const reading = fromSafeExam(readingExamDto);
    expect(draftsFromSnapshots(reading, [{ ...snap, questionId: Q_TFNG, value: "TRUE", markedForReview: true }]).get(Q_TFNG))
      .toEqual({ kind: "reading", value: "TRUE", markedForReview: true });
    const writing = fromSafeExam(writingExamDto);
    expect(draftsFromSnapshots(writing, [{ ...snap, questionId: ESSAY_ID, value: null, markedForReview: false }]).get(ESSAY_ID))
      .toEqual({ kind: "writing", essay: "" });
  });

  it("[TC-021][AC1-US-TAKE-06][NFR-REL-03] restores unsynced device changes over the server copy and lets the server win for confirmed ones", () => {
    const server = new Map([
      ["q1", { kind: "reading" as const, value: "B", markedForReview: false }],
      ["q2", { kind: "reading" as const, value: "C", markedForReview: true }],
      ["q3", { kind: "reading" as const, value: "D", markedForReview: false }],
    ]);
    const merged = mergeRestored(server, [
      record("q1", { syncStatus: "pending", answer: { kind: "reading", value: "A", markedForReview: false } }),
      record("q2", { syncStatus: "synced", answer: { kind: "reading", value: "A", markedForReview: false } }),
      record("q3", { syncStatus: "rejected", answer: { kind: "reading", value: "A", markedForReview: false } }),
      record("q4", { syncStatus: "synced", answer: { kind: "reading", value: "A", markedForReview: false } }),
    ]);
    expect(Object.fromEntries([...merged].map(([id, answer]) => [id, answer.kind === "reading" ? answer.value : null])))
      .toEqual({ q1: "A", q2: "C", q3: "D", q4: "A" });
    expect(mergeRestored(undefined, [record("q9", {})]).get("q9")).toBeDefined();
  });

  it("[TC-189][AC3-US-TAKE-07][FR-TAKE-08] reuses the submit operationKey only for an identical retry", () => {
    const change = { clientId: "c", clientSeq: 3, anchorToken: "t", elapsedMs: 1, questionId: "q", value: "A", markedForReview: false };
    expect(submitSignatureOf("MANUAL", [change])).toBe(submitSignatureOf("MANUAL", [{ ...change, elapsedMs: 9 }]));
    expect(submitSignatureOf("MANUAL", [change])).not.toBe(submitSignatureOf("AUTO", [change]));
    expect(submitSignatureOf("MANUAL", [change])).not.toBe(submitSignatureOf("MANUAL", [{ ...change, clientSeq: 4 }]));
  });
});
