export interface ErrorDetail {
  /** JSON Pointer tới field lỗi, ví dụ "/email" (API contract v1.1 §3, schema ErrorDetail). */
  path?: string;
  code: string;
  message: string;
}

/**
 * Lỗi nghiệp vụ có mã ổn định để frontend xử lý.
 * Format response theo API contract v1.1 §2–3: { error: { code, message, details } }.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const errors = {
  malformed: () => new AppError(400, "MALFORMED_REQUEST", "Yêu cầu không hợp lệ."),
  unauthenticated: () => new AppError(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục."),
  invalidCredentials: () =>
    new AppError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng."),
  forbidden: () => new AppError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này."),
  csrfRejected: () =>
    new AppError(403, "CSRF_REJECTED", "Yêu cầu không đến từ nguồn được phép."),
  notFound: () => new AppError(404, "NOT_FOUND", "Không tìm thấy tài nguyên."),
  invalidJoinCode: () => new AppError(404, "INVALID_JOIN_CODE", "Mã lớp không hợp lệ."),
  emailInUse: () =>
    new AppError(409, "EMAIL_IN_USE", "Email này đã được sử dụng.", [
      { path: "/email", code: "EMAIL_IN_USE", message: "Email này đã được sử dụng." },
    ]),
  idempotencyConflict: () =>
    new AppError(409, "IDEMPOTENCY_CONFLICT", "Idempotency-Key đã được dùng cho một yêu cầu khác."),
  classArchived: (message = "Lớp đã lưu trữ, không thể thay đổi.") =>
    new AppError(409, "CLASS_ARCHIVED", message),
  classBusy: () =>
    new AppError(
      409,
      "CLASS_BUSY",
      "Lớp còn bài giao chưa qua deadline hoặc bài làm chưa đóng, không thể lưu trữ.",
    ),
  activeAttemptExists: () =>
    new AppError(409, "ACTIVE_ATTEMPT_EXISTS", "Học sinh còn bài làm chưa đóng, không thể xóa khỏi lớp."),
  examLocked: () =>
    new AppError(409, "EXAM_LOCKED", "Đề đã được giao nên nội dung và đáp án bị khóa; chỉ sửa được tiêu đề."),
  validation: (details: ErrorDetail[], code = "VALIDATION_ERROR") =>
    new AppError(422, code, "Dữ liệu không hợp lệ.", details),
  serviceUnavailable: (message: string) => new AppError(503, "SERVICE_UNAVAILABLE", message),
  // Attempt (API contract v1.1.1 API-28..31, §7.2)
  reauthRequired: () =>
    new AppError(401, "REAUTH_REQUIRED", "Phiên đăng nhập sắp hết hạn, hãy đăng nhập lại trước khi bắt đầu làm bài."),
  assignmentNotOpen: () => new AppError(409, "ASSIGNMENT_NOT_OPEN", "Bài giao chưa mở hoặc đã quá hạn."),
  attemptClosed: () => new AppError(409, "ATTEMPT_CLOSED", "Bài làm đã nộp."),
  attemptExpired: () => new AppError(409, "ATTEMPT_EXPIRED", "Bài làm đã hết giờ."),
  graceExpired: () => new AppError(409, "GRACE_EXPIRED", "Đã hết 30 giây ân hạn, không nhận thêm thay đổi."),
  // Student results (API-35/36, FR-GRD-05/06)
  attemptNotSubmitted: () => new AppError(409, "ATTEMPT_NOT_SUBMITTED", "Bài làm chưa được nộp."),
  reviewNotAvailable: () => new AppError(409, "REVIEW_NOT_AVAILABLE", "Đáp án chưa được công bố."),
  wrongExamSkill: () => new AppError(422, "WRONG_EXAM_SKILL", "Chỉ xem đáp án cho bài Reading."),
};
