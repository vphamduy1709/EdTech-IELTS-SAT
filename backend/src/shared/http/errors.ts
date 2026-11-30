export interface ErrorDetail {
  /** JSON Pointer tới field lỗi, ví dụ "/email". */
  pointer: string;
  message: string;
}

/**
 * Lỗi nghiệp vụ có mã ổn định để frontend xử lý.
 * Format response theo overall-design.md §3.1: { error: { code, message, details } }.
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
  unauthenticated: () => new AppError(401, "UNAUTHENTICATED", "Bạn cần đăng nhập để tiếp tục."),
  invalidCredentials: () =>
    new AppError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng."),
  forbidden: () => new AppError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này."),
  originForbidden: () =>
    new AppError(403, "ORIGIN_FORBIDDEN", "Yêu cầu không đến từ nguồn được phép."),
  notFound: () => new AppError(404, "NOT_FOUND", "Không tìm thấy tài nguyên."),
  invalidJoinCode: () => new AppError(404, "INVALID_JOIN_CODE", "Mã lớp không hợp lệ."),
  emailTaken: () =>
    new AppError(409, "EMAIL_TAKEN", "Email này đã được sử dụng.", [
      { pointer: "/email", message: "Email này đã được sử dụng." },
    ]),
  validation: (details: ErrorDetail[]) =>
    new AppError(422, "VALIDATION_FAILED", "Dữ liệu không hợp lệ.", details),
  serviceUnavailable: (message: string) =>
    new AppError(503, "SERVICE_UNAVAILABLE", message),
};
