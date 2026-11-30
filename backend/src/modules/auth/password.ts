import argon2 from "argon2";

// Argon2id với salt ngẫu nhiên do thư viện tạo (NFR-SEC-01, BR-AUTH-04).
export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    // Hash hỏng không được làm sập request; coi như sai mật khẩu.
    return false;
  }
}

/**
 * Hash giả dùng khi email không tồn tại, để thời gian phản hồi của login
 * không lộ việc email có hay không (BR-AUTH-06).
 */
export const DUMMY_HASH: Promise<string> = hashPassword("dummy-password-for-timing");
