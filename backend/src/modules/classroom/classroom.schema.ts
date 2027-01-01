import { z } from "zod";
import type { ErrorDetail } from "../../shared/http/errors.js";

// Band IELTS: 0–9, bước 0.5 (BR-CLS-01; API contract v1.1 ClassInput.targetBand multipleOf 0.5).
const targetBand = z
  .number()
  .min(0)
  .max(9)
  .refine((v) => Number.isInteger(v * 2), "Band mục tiêu phải theo bước 0.5.");

const name = z.string().trim().min(1).max(255);

/** ClassInput (API contract v1.1): name, description, targetBand đều bắt buộc. */
// AC: AC5-US-CLS-01
export const createClassSchema = z
  .object({
    name,
    description: z.string().trim(),
    targetBand,
  })
  .strict();

/** ClassPatch: chỉ name/description/targetBand, đều tùy chọn và không nhận null. */
// AC: AC5-US-CLS-01
export const updateClassSchema = z
  .object({
    name: name.optional(),
    description: z.string().trim().optional(),
    targetBand: targetBand.optional(),
  })
  .strict();

/** JoinCodeInput: { code } dài 1–32; service chuẩn hóa trim/uppercase. */
export const joinCodeBody = z
  .object({
    code: z.string().trim().min(1).max(32),
  })
  .strict();

const isoDateTime = z.iso.datetime({ offset: true });

export const MEETING_URL_MESSAGE = "Link phòng học phải là URL http hoặc https hợp lệ.";
export const SESSION_TIME_MESSAGE = "Giờ kết thúc phải sau giờ bắt đầu.";

/** SessionInput (API contract v1.1): startsAt, endsAt, meetingUrl; không có title trên wire. */
// AC: AC2-US-CLS-05
export const createSessionSchema = z
  .object({
    startsAt: isoDateTime,
    endsAt: isoDateTime,
    meetingUrl: z
      .string()
      .trim()
      .max(2048)
      .refine((v) => {
        try {
          const u = new URL(v);
          return u.protocol === "http:" || u.protocol === "https:";
        } catch {
          return false;
        }
      }, MEETING_URL_MESSAGE),
  })
  .strict()
  .superRefine((v, ctx) => {
    // BR-CLS-07: giờ kết thúc phải sau giờ bắt đầu; lỗi gắn đúng ô endsAt.
    if (new Date(v.endsAt).getTime() <= new Date(v.startsAt).getTime()) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: SESSION_TIME_MESSAGE, input: v.endsAt });
    }
  });

/**
 * Mã lỗi 422 riêng của API-14 (INVALID_SESSION_TIME, INVALID_MEETING_URL) khi chỉ một loại lỗi đó;
 * nhiều loại lỗi cùng lúc dùng VALIDATION_ERROR.
 */
export function sessionErrorCode(details: ErrorDetail[]): string | undefined {
  if (details.length > 0 && details.every((d) => d.path === "/endsAt" && d.message === SESSION_TIME_MESSAGE)) {
    return "INVALID_SESSION_TIME";
  }
  if (details.length > 0 && details.every((d) => d.path === "/meetingUrl")) {
    return "INVALID_MEETING_URL";
  }
  return undefined;
}

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
