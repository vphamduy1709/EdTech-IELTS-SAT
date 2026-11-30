import { z } from "zod";

// Email được chuẩn hóa về chữ thường khi lưu và khi tra cứu (edge case trong spec.md).
const email = z.string().trim().toLowerCase().email().max(254);

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100),
    email,
    password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự.").max(128),
    role: z.enum(["teacher", "student"]),
  })
  .strict();

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1).max(128),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
