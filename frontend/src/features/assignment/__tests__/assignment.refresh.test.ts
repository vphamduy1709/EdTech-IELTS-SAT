import { describe, expect, it } from "vitest";
import { nextAssignmentRefresh } from "../assignment.refresh.ts";
import type { StudentAssignment } from "../assignment.api.ts";

describe("[FR-ASG-02][FR-ASG-03] làm mới cổng bài theo giờ server", () => {
  const open: StudentAssignment = {
    id: "a1", classId: "c1", examId: "e1", title: "Writing", skill: "WRITING", durationMinutes: 45,
    opensAt: "2026-12-09T10:00:00Z", deadline: "2026-12-09T11:00:00Z", createdAt: "2026-12-09T00:00:00Z",
    serverNow: "2026-12-09T10:59:00Z", status: "OPEN", canStartOrResume: true, attemptId: null,
  };

  it("chọn mốc đổi trạng thái gần nhất từ các timestamp server", () => {
    const later: StudentAssignment = { ...open, opensAt: "2026-12-09T10:59:30Z", status: "NOT_OPEN", canStartOrResume: false };
    expect(nextAssignmentRefresh([open])).toBe(60_001);
    expect(nextAssignmentRefresh([open, later])).toBe(30_000);
  });

  it("kiểm tra lại lượt đang làm và bỏ lịch chờ nếu toàn bộ bài đã đóng", () => {
    expect(nextAssignmentRefresh([{ ...open, attemptId: "x" }])).toBe(30_000);
    expect(nextAssignmentRefresh([{ ...open, status: "OVERDUE", canStartOrResume: false }])).toBeNull();
  });
});
