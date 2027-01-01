import { describe, expect, it } from "vitest";
import { parseRubric, writingBand } from "../writing-band.js";

describe("[FR-GRD-04] BR-GRD-04 Writing", () => {
  it.each([
    [[6.5, 6, 6, 6], 6],
    [[6.5, 6.5, 6, 6], 6.5],
    [[7, 6.5, 6.5, 6.5], 6.5],
    [[7, 7, 6.5, 6.5], 7],
    [[0, 0, 0, 0], 0],
    [[9, 9, 9, 9], 9],
  ] as const)("[TC-028][AC1-US-GRD-03] rounds %j to %d", (scores, expected) => {
    expect(writingBand(scores)).toBe(expected);
  });

  it.each([-0.5, 9.5, 6.25, "6", true])("[TC-210][AC3-US-GRD-03] rejects %j", (score) => {
    expect(() => parseRubric({ scores: [{ criterion: "LR", score, comment: "" }] }, false)).toThrow();
  });
});
