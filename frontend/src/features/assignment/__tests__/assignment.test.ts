import { describe, expect, it } from "vitest";
import { assignmentFormSchema } from "../assignment.form.ts";
import { nextAssignmentRefresh } from "../assignment.refresh.ts";
import type { StudentAssignment } from "../assignment.api.ts";

const input = {
  classId: "4c066c35-35c5-4a36-9ddc-907a37a007f9",
  examId: "6cf46fea-0049-49e9-8dc4-54bba7cfd356",
  opensAt: "2026-12-09T18:00",
  deadline: "2026-12-09T19:00",
  durationMinutes: "45",
};

describe("[FR-ASG-01] ràng buộc form giao bài", () => {
  it("gửi thời gian UTC và số phút kiểu số cho API-24", () => {
    expect(assignmentFormSchema.parse(input)).toEqual({
      ...input,
      opensAt: new Date(input.opensAt).toISOString(),
      deadline: new Date(input.deadline).toISOString(),
      durationMinutes: 45,
    });
  });

  it.each(["0", "1.5", "", "999999999999"])("báo lỗi ngay tại thời lượng: %s", (durationMinutes) => {
    const result = assignmentFormSchema.safeParse({ ...input, durationMinutes });
    expect(result.error?.issues[0]?.path).toEqual(["durationMinutes"]);
  });

  it("báo lỗi tại hạn nộp khi thời gian không theo thứ tự", () => {
    const result = assignmentFormSchema.safeParse({ ...input, deadline: input.opensAt });
    expect(result.error?.issues[0]?.path).toEqual(["deadline"]);
  });
});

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
