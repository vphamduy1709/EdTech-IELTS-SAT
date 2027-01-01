import { describe, expect, it } from "vitest";
import { gradingFixture, scores } from "../writing-helpers.js";

describe("[UC-07][US-GRD-03][FR-GRD-02][FR-GRD-03] giáo viên mở bài Writing để chấm", () => {
  it("[TC-027][AC2-US-GRD-03] reads the frozen essay with its word count and the four saved criteria", async () => {
    const { attemptId, work, draft } = await gradingFixture();
    expect((await work().expect(200)).body.data).toEqual({
      attemptId, prompt: "Discuss both views.", minWords: 250, essay: "One two three", wordCount: 3, gradeStatus: null, overallBand: null, criteria: [],
    });
    await draft().send({ scores }).expect(200);
    expect((await work().expect(200)).body.data).toMatchObject({ gradeStatus: "DRAFT", overallBand: 6.5, criteria: scores });
  });
});
