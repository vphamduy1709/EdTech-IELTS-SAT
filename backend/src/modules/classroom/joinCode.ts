import { randomInt } from "node:crypto";

// Bảng chữ không có 0/O/1/I/L để tránh nhầm khi đọc hoặc gõ mã (database-design.md §5).
export const JOIN_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const JOIN_CODE_LENGTH = 6;

/** Sinh mã tham gia 6 ký tự bằng CSPRNG (BR-CLS-03). */
export function generateJoinCode(): string {
  let code = "";
  for (let i = 0; i < JOIN_CODE_LENGTH; i += 1) {
    code += JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)];
  }
  return code;
}

/** Chuẩn hóa mã người dùng nhập: bỏ khoảng trắng, đổi chữ hoa (so khớp không phân biệt hoa thường). */
export function normalizeJoinCode(input: string): string {
  return input.trim().toUpperCase();
}
