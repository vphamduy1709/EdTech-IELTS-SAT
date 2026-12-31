import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";



/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupFormTest() {
  afterEach(cleanup);
}
