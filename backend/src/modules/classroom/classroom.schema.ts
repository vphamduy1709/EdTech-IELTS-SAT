import { z } from "zod";

// Band IELTS: 0–9, bước 0.5 (BR-CLS-01).
const targetBand = z
  .number()
  .min(0)
  .max(9)
  .refine((v) => Number.isInteger(v * 2), "Band mục tiêu phải theo bước 0.5.");

export const createClassSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(1000).optional(),
    targetBand: targetBand.nullable().optional(),
  })
  .strict();

export const updateClassSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    targetBand: targetBand.nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, "Cần ít nhất một trường để cập nhật.");

// Mã có thể nhập thường hoặc có khoảng trắng; service sẽ chuẩn hóa. Sai định dạng → 404 như mã không tồn tại.
export const joinCodeBody = z
  .object({
    joinCode: z.string().trim().min(1).max(16),
  })
  .strict();

const isoDateTime = z.iso.datetime({ offset: true });

export const createSessionSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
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
      }, "Link phòng học phải là URL http hoặc https hợp lệ."),
  })
  .strict()
  .superRefine((v, ctx) => {
    // BR-CLS-07: giờ kết thúc phải sau giờ bắt đầu; lỗi gắn đúng ô endsAt.
    if (new Date(v.endsAt).getTime() <= new Date(v.startsAt).getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Giờ kết thúc phải sau giờ bắt đầu.",
        input: v.endsAt,
      });
    }
  });

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
