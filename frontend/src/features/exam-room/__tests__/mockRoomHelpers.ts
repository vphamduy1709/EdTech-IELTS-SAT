import { afterEach, beforeEach, vi } from "vitest";

export const candidateName = "Nguyễn Thị Thảo";

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupMockRoomTest() {
  beforeEach(() => {
    // jsdom lacks the native dialog methods; Playwright exercises the real dialog.
    HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
    HTMLDialogElement.prototype.close ??= function () { this.open = false; };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
}
