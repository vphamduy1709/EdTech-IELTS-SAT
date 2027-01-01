import { createHash } from "node:crypto";
import { z } from "zod";
import { criteria } from "../writing-band.js";

/** Band 0–9 bước 0,5 dạng danh sách giá trị, để nhà cung cấp ép được ngay trong JSON Schema (BR-GRD-06). */
const halfBands = Array.from({ length: 19 }, (_, i) => i / 2);
const criterionSchema = z.strictObject({ score: z.literal(halfBands), comment: z.string().trim().min(1) });

/** Định dạng yêu cầu LLM trả về. Bốn khóa cố định nên không thể thiếu hoặc trùng tiêu chí. */
export const suggestionSchema = z.strictObject({
  scores: z.strictObject({ TR: criterionSchema, CC: criterionSchema, LR: criterionSchema, GRA: criterionSchema }),
  issues: z.array(z.strictObject({
    type: z.enum(["GRAMMAR", "VOCABULARY"]),
    quote: z.string().trim().min(1),
    explanation: z.string().trim().min(1),
  })).max(20),
});

/** AISuggestionView (API contract v1.1.1, API-38). */
export interface AiSuggestion {
  scores: Array<{ criterion: (typeof criteria)[number]; score: number; comment: string }>;
  issues: Array<{ type: "GRAMMAR" | "VOCABULARY"; quote: string; explanation: string }>;
}

/** Bỏ qua khác biệt về khoảng trắng và kiểu dấu nháy khi đối chiếu trích dẫn. */
const normalize = (text: string) =>
  text.normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

/** NFR-SEC-04: trả null khi sai JSON, sai định dạng, band ngoài miền, hoặc trích dẫn không có trong bài. */
// AC: AC2-US-GRD-05
export function parseSuggestion(output: string, essay: string): AiSuggestion | null {
  let raw: unknown;
  try {
    raw = JSON.parse(output);
  } catch {
    return null;
  }
  const parsed = suggestionSchema.safeParse(raw);
  if (!parsed.success) return null;
  const source = normalize(essay);
  if (parsed.data.issues.some((issue) => !source.includes(normalize(issue.quote)))) return null;
  return {
    scores: criteria.map((criterion) => ({ criterion, ...parsed.data.scores[criterion] })),
    issues: parsed.data.issues,
  };
}

/** database-design.md §9: input_hash = hash(prompt_version + bài làm). */
export const hashInput = (promptVersion: string, essay: string) =>
  createHash("sha256").update(`${promptVersion}\n${essay}`).digest("hex");
