import type { StudentAttempt, SubmissionAttempt } from "./ports.js";

/** Cổng tạo Attempt lần đầu, gồm cả đúng thời điểm mở và đúng deadline. */
// AC: AC1-US-ASG-02
export function isAssignmentStartOpen(opensAt: Date, deadline: Date, serverNow: Date) {
  return opensAt <= serverNow && serverNow <= deadline;
}

// AC: AC1-US-ASG-03
export function assignmentState(
  window: { opensAt: Date; dueAt: Date },
  serverNow: Date,
  activeClass: boolean,
  attempt?: StudentAttempt,
) {
  if (attempt?.status === "submitted") {
    return { status: attempt.graded ? "GRADED" as const : "SUBMITTED" as const, canStartOrResume: false };
  }
  if (attempt?.status === "in_progress") {
    return { status: "OPEN" as const, canStartOrResume: activeClass && serverNow < attempt.endsAt };
  }
  if (isAssignmentStartOpen(window.opensAt, window.dueAt, serverNow)) {
    return { status: "OPEN" as const, canStartOrResume: activeClass };
  }
  return { status: serverNow < window.opensAt ? "NOT_OPEN" as const : "OVERDUE" as const, canStartOrResume: false };
}

export function submissionState(attempt?: SubmissionAttempt) {
  if (attempt?.status === "submitted") {
    const { submittedAt, band, gradeStatus } = attempt;
    return { status: "SUBMITTED" as const, submittedAt: submittedAt.toISOString(), band, gradeStatus };
  }
  return { status: "NOT_SUBMITTED" as const, submittedAt: null, band: null, gradeStatus: null };
}
