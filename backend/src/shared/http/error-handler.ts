import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errors.js";

/** Bọc handler async để lỗi được chuyển vào errorHandler (Express 4 không tự làm việc này). */
export function asyncHandler<T extends Request>(
  fn: (req: T, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: T, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

// Express nhận diện error handler qua đúng 4 tham số, nên `next` phải có dù không dùng.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  // Lỗi parse JSON hoặc body quá lớn từ body-parser (có thuộc tính status 4xx).
  const httpStatus = (err as { status?: number }).status;
  if (typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500) {
    const code = httpStatus === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST";
    res.status(httpStatus).json({
      error: { code, message: "Yêu cầu không hợp lệ.", details: [] },
    });
    return;
  }

  // Không log body hay header (BR-AUTH-04); chỉ log stack để debug.
  console.error("Unhandled error:", err instanceof Error ? err.stack : err);
  res.status(500).json({
    error: { code: "INTERNAL", message: "Lỗi hệ thống.", details: [] },
  });
}
