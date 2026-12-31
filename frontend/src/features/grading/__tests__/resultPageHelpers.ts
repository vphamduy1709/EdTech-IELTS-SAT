import { beforeEach, vi } from "vitest";
import * as api from "../grading.api.ts";

export const result = vi.mocked(api.getStudentResult);

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupResultPageTest() {
  beforeEach(() => { vi.clearAllMocks(); });
}
