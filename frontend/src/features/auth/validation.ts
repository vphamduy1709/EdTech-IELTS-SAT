import { z } from "zod";

// Kiểm tra phía client chỉ để báo lỗi nhanh; server luôn kiểm tra lại (BR-AUTH-07).
export const registerFormSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ và tên."),
  email: z.string().trim().email("Email không đúng định dạng."),
  password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự."),
  role: z.enum(["TEACHER", "STUDENT"], { message: "Vui lòng chọn vai trò." }),
});

export const loginFormSchema = z.object({
  email: z.string().trim().email("Email không đúng định dạng."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
