import type { ExamSkill, StudentAssignment } from "./assignment.api.ts";

export const skillLabels: Record<ExamSkill, string> = { READING: "Reading", WRITING: "Writing" };

export const statusLabels: Record<StudentAssignment["status"], string> = {
  NOT_OPEN: "Chưa mở",
  OPEN: "Đang mở",
  SUBMITTED: "Đã nộp",
  GRADED: "Đã chấm",
  OVERDUE: "Quá hạn",
};
