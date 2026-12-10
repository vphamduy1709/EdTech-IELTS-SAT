import type { Prisma } from "@prisma/client";
import { listClassAssignmentIds } from "../assignment/assignment.attempt-port.js";
import type { AssignmentAttemptPort, StudentAttempt, SubmissionAttempt } from "../assignment/ports.js";
import { listGradeSummaries } from "../grading/grade-status.port.js";
import { prisma } from "../../shared/db/prisma.js";

/**
 * Adapter thật của AssignmentAttemptPort (thay emptyAttemptPort, specs/006 T027).
 * AssignmentManagement/ClassManagement đã kiểm quyền trước khi gọi; ở đây chỉ lọc theo org và người dùng.
 */
export const prismaAttemptPort: AssignmentAttemptPort = {
  async listStudentAttempts(user, assignmentIds, db) {
    if (assignmentIds.length === 0) return [];
    const rows = await db.attempt.findMany({
      where: { orgId: user.orgId, studentId: user.id, assignmentId: { in: assignmentIds } },
      select: { id: true, assignmentId: true, status: true, endsAt: true, resultStatus: true },
    });
    return rows.map((row): StudentAttempt => (row.status === "submitted"
      ? { id: row.id, assignmentId: row.assignmentId, status: "submitted", graded: row.resultStatus === "graded" }
      : { id: row.id, assignmentId: row.assignmentId, status: "in_progress", endsAt: row.endsAt }));
  },

  async listSubmittedAssignmentIds(user, db) {
    const rows = await db.attempt.findMany({
      where: { orgId: user.orgId, studentId: user.id, status: "submitted" },
      select: { assignmentId: true },
    });
    return rows.map(({ assignmentId }) => assignmentId);
  },

  async listSubmissionAttempts(user, assignmentId, db) {
    const rows = await db.attempt.findMany({
      where: { orgId: user.orgId, assignmentId },
      select: { id: true, studentId: true, status: true, submittedAt: true, band: true },
    });
    const grades = await listGradeSummaries(rows.filter(({ status }) => status === "submitted").map(({ id }) => id), db);
    return rows.map((row): SubmissionAttempt => {
      if (row.status !== "submitted" || !row.submittedAt) {
        return { id: row.id, studentId: row.studentId, status: "in_progress" };
      }
      const grade = grades.get(row.id);
      return {
        id: row.id,
        studentId: row.studentId,
        status: "submitted",
        submittedAt: row.submittedAt,
        band: row.band !== null ? Number(row.band) : grade?.overallBand ?? null,
        gradeStatus: grade?.status ?? null,
      };
    });
  },

  async hasOpenAttempt(classId, studentId, db: Prisma.TransactionClient = prisma) {
    const assignmentIds = await listClassAssignmentIds(classId, db);
    if (assignmentIds.length === 0) return false;
    const open = await db.attempt.findFirst({
      where: { assignmentId: { in: assignmentIds }, status: "in_progress", ...(studentId ? { studentId } : {}) },
      select: { id: true },
    });
    return open !== null;
  },
};
