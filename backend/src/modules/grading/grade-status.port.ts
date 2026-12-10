import type { Prisma } from "@prisma/client";

/**
 * Port GradingManagement → AttemptManagement: trạng thái bài chấm Writing cho danh sách bài nộp của Teacher
 * (API-27, SubmissionAttempt.gradeStatus). Chỉ dùng cho projection Teacher; Student không bao giờ thấy nháp.
 */
export async function listGradeSummaries(attemptIds: string[], db: Prisma.TransactionClient) {
  if (attemptIds.length === 0) return new Map<string, { status: "DRAFT" | "PUBLISHED"; overallBand: number | null }>();
  const rows = await db.grade.findMany({
    where: { attemptId: { in: attemptIds } },
    select: { attemptId: true, status: true, overallBand: true },
  });
  return new Map(rows.map((row) => [row.attemptId, {
    status: row.status === "published" ? "PUBLISHED" as const : "DRAFT" as const,
    overallBand: row.overallBand === null ? null : Number(row.overallBand),
  }]));
}
