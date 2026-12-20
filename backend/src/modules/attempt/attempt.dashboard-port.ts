import type { Prisma } from "@prisma/client";

interface AssignmentStats {
  assignmentId: string;
  submittedCount: number;
  submittedOutsideRoster: number;
  meanBand: number | null;
}

/** Tổng hợp tất cả bài đã giao trong một lần đọc. Caller cung cấp scope lớp đã kiểm quyền. */
export async function listAssignmentStats(
  orgId: string, assignmentIds: string[], activeStudentIds: string[], db: Prisma.TransactionClient,
) {
  if (!assignmentIds.length) return [];
  return db.$queryRaw<AssignmentStats[]>`
    SELECT assignment_id AS "assignmentId",
           COUNT(*)::int AS "submittedCount",
           (COUNT(*) FILTER (WHERE NOT (student_id = ANY(${activeStudentIds}::uuid[]))))::int AS "submittedOutsideRoster",
           (AVG(band) FILTER (WHERE result_status = 'graded'))::double precision AS "meanBand"
    FROM attempts
    WHERE org_id = ${orgId}::uuid AND assignment_id = ANY(${assignmentIds}::uuid[]) AND status = 'submitted'
    GROUP BY assignment_id`;
}

export async function listSubmittedClassScores(orgId: string, assignmentIds: string[], db: Prisma.TransactionClient) {
  if (!assignmentIds.length) return [];
  const rows = await db.attempt.findMany({
    where: { orgId, assignmentId: { in: assignmentIds }, status: "submitted" },
    select: {
      assignmentId: true, submittedAt: true, resultStatus: true, band: true,
      student: { select: { id: true, fullName: true } },
    },
    orderBy: { studentId: "asc" },
  });
  return rows.map(({ assignmentId, student, submittedAt, resultStatus, band }) => ({
    assignmentId, student, submittedAt,
    band: resultStatus === "graded" && band !== null ? Number(band) : null,
  }));
}
