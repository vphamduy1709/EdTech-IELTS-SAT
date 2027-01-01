import { describe, expect, it } from "vitest";
import { assignmentFormSchema } from "../assignment.form.ts";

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

  it.each(["0", "1.5", "", "999999999999"])("[TC-146][AC2-US-ASG-01] báo lỗi ngay tại thời lượng: %s", (durationMinutes) => {
    const result = assignmentFormSchema.safeParse({ ...input, durationMinutes });
    expect(result.error?.issues[0]?.path).toEqual(["durationMinutes"]);
  });

  it("[TC-145][AC2-US-ASG-01] báo lỗi tại hạn nộp khi thời gian không theo thứ tự", () => {
    const result = assignmentFormSchema.safeParse({ ...input, deadline: input.opensAt });
    expect(result.error?.issues[0]?.path).toEqual(["deadline"]);
  });
});
