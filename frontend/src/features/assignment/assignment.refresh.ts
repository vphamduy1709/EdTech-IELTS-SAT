import type { StudentAssignment } from "./assignment.api.ts";

/** Tính thời gian chờ từ snapshot của server để tự tải lại ở mốc đổi trạng thái. */
export function nextAssignmentRefresh(items: StudentAssignment[]) {
  let delay = Infinity;
  for (const item of items) {
    if (item.status === "NOT_OPEN") {
      delay = Math.min(delay, Date.parse(item.opensAt) - Date.parse(item.serverNow));
    } else if (item.status === "OPEN" && item.canStartOrResume) {
      // API-25 không trả endsAt của lượt làm đã mở, nên hỏi lại server định kỳ.
      const untilDeadline = Date.parse(item.deadline) - Date.parse(item.serverNow) + 1;
      delay = Math.min(delay, item.attemptId ? 30_000 : untilDeadline);
    }
  }
  return Number.isFinite(delay) ? Math.max(250, Math.min(delay, 2_147_483_647)) : null;
}
