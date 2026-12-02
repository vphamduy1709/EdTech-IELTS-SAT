import { useCallback, useRef } from "react";
import { ApiError } from "../../lib/api-client.ts";

/**
 * Giữ một Idempotency-Key cho mỗi thao tác cho tới khi biết chắc kết quả (API contract v1.1 §2:
 * "không tạo key mới nếu outcome chưa rõ"). Server đã trả lời (thành công hoặc ApiError) thì bỏ key;
 * lỗi mạng thì giữ key để lần thử lại được server nhận ra là cùng một yêu cầu.
 */
export function useIdempotencyKey() {
  const ref = useRef<string | null>(null);
  const current = useCallback(() => {
    ref.current ??= crypto.randomUUID();
    return ref.current;
  }, []);
  const settle = useCallback((error?: unknown) => {
    if (error === undefined || error instanceof ApiError) ref.current = null;
  }, []);
  return { current, settle };
}

/** Chạy mutation với key đang giữ và cập nhật trạng thái key theo kết quả. */
export async function withKey<T>(keys: ReturnType<typeof useIdempotencyKey>, run: (key: string) => Promise<T>): Promise<T> {
  try {
    const result = await run(keys.current());
    keys.settle();
    return result;
  } catch (error) {
    keys.settle(error);
    throw error;
  }
}
