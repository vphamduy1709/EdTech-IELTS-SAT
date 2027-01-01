import { z } from "zod";

// Email được chuẩn hóa về chữ thường khi lưu và khi tra cứu (edge case trong spec.md; unique lower(email)).
const email = z.string().trim().toLowerCase().email().max(254);

// Giới hạn theo API contract v1.1 §2 và schema RegisterInput/LoginInput: tên ≤ 255, mật khẩu 8–1024 khi đăng ký.
// AC: AC2-US-AUTH-01
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(1).max(255),
    email,
    password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự.").max(1024),
    role: z.enum(["TEACHER", "STUDENT"]),
  })
  .strict();

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1).max(1024),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
