import { z } from "zod";
import { AppError } from "../../shared/http/errors.js";

export const criteria = ["TR", "CC", "LR", "GRA"] as const;
const rubric = z.strictObject({
  scores: z.array(z.strictObject({
    criterion: z.enum(criteria),
    score: z.number().min(0).max(9).refine(n => Number.isInteger(n * 2)).nullable().default(null),
    comment: z.string(),
  })).max(4),
});

// AC: AC3-US-GRD-03, AC2-US-GRD-04
export function parseRubric(body: unknown, publish: boolean) {
  const input = rubric.safeParse(body);
  const scores = input.data?.scores;
  if (!scores || new Set(scores.map(s => s.criterion)).size !== scores.length ||
      (publish && (scores.length !== 4 || scores.some(s => s.score === null)))) {
    throw new AppError(422, "INVALID_RUBRIC", "Kiểm tra tiêu chí và điểm 0–9 theo bước 0,5.");
  }
  return scores;
}

// BR-GRD-04: sum integer half-bands and round the mean half-up using integer division.
// AC: AC1-US-GRD-03
export function writingBand(scores: readonly (number | null)[]) {
  if (scores.length !== 4) return null;
  let halves = 0;
  for (const score of scores) {
    if (score === null) return null;
    halves += score * 2;
  }
  return Math.floor((halves + 2) / 4) / 2;
}
