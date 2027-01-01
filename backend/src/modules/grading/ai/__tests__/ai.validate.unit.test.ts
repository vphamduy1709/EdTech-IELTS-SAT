import { describe, expect, it } from "vitest";
import { MockAiProvider } from "../ai.provider.js";
import { hashInput, parseSuggestion } from "../ai.validate.js";

const essay = "Some people believes that\ncars are bad. It’s a big problem.";
const item = { score: 6.5, comment: "Ổn" };
const issue = { type: "GRAMMAR", quote: "people believes", explanation: "believe" };
const valid = { scores: { TR: item, CC: item, LR: item, GRA: item }, issues: [issue] };
const parse = (value: unknown) => parseSuggestion(JSON.stringify(value), essay);

describe("[NFR-SEC-04] AI result validation", () => {
  it("maps a valid result to AISuggestionView", () => {
    expect(parse(valid)).toEqual({
      scores: ["TR", "CC", "LR", "GRA"].map((criterion) => ({ criterion, ...item })), issues: [issue],
    });
  });

  it.each([0, 0.5, 9])("accepts band %s", (score) => {
    expect(parse({ ...valid, scores: { ...valid.scores, TR: { ...item, score } } })).not.toBeNull();
  });

  it.each([-0.5, 6.25, 9.5, 10, "6.5", null])("[TC-216][AC2-US-GRD-05] rejects band %s", (score) => {
    expect(parse({ ...valid, scores: { ...valid.scores, TR: { ...item, score } } })).toBeNull();
  });

  it("[TC-216][AC2-US-GRD-05] rejects broken JSON, missing or unknown fields and empty text", () => {
    expect(parseSuggestion("{\"scores\":", essay)).toBeNull();
    expect(parseSuggestion("", essay)).toBeNull();
    const { TR, CC, LR } = valid.scores;
    for (const bad of [
      { scores: { TR, CC, LR }, issues: [] },
      { scores: valid.scores },
      { ...valid, overallBand: 7 },
      { ...valid, scores: { ...valid.scores, GRA: { score: 6 } } },
      { ...valid, scores: { ...valid.scores, GRA: { score: 6, comment: " " } } },
      { ...valid, issues: [{ ...issue, type: "SPELLING" }] },
      { ...valid, issues: [{ ...issue, quote: " " }] },
    ]) expect(parse(bad)).toBeNull();
  });

  it("[TC-216][AC2-US-GRD-05] requires every quote to exist in the essay, ignoring whitespace and quote style", () => {
    expect(parse({ ...valid, issues: [{ ...issue, quote: "that cars" }, { ...issue, quote: "It's a big" }] })).not.toBeNull();
    expect(parse({ ...valid, issues: [issue, { ...issue, quote: "never written" }] })).toBeNull();
  });

  it("hashes prompt version and essay", () => {
    expect(hashInput("v1", essay)).toBe(hashInput("v1", essay));
    expect(hashInput("v2", essay)).not.toBe(hashInput("v1", essay));
    expect(hashInput("v1", `${essay} `)).not.toBe(hashInput("v1", essay));
  });

  it("keeps the mock provider output valid", async () => {
    expect(parseSuggestion((await new MockAiProvider().suggest()).text, essay)).not.toBeNull();
  });
});
