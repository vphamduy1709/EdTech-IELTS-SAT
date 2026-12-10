import type { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/auth.types.js";

interface AttemptIdentity {
  id: string;
  assignmentId: string;
}

export type StudentAttempt = AttemptIdentity & (
  | { status: "in_progress"; endsAt: Date }
  | { status: "submitted"; graded: boolean }
);

export type SubmissionAttempt = { id: string; studentId: string } & (
  | { status: "in_progress" }
  | { status: "submitted"; submittedAt: Date; band: number | null; gradeStatus: "DRAFT" | "PUBLISHED" | null }
);

/** AttemptManagement cung cấp các projection đã lọc quyền khi nối T-027. */
export interface AssignmentAttemptPort {
  listStudentAttempts(user: AuthUser, assignmentIds: string[], db: Prisma.TransactionClient): Promise<StudentAttempt[]>;
  listSubmittedAssignmentIds(user: AuthUser, db: Prisma.TransactionClient): Promise<string[]>;
  /** Projection Teacher có thể lấy điểm nháp đủ rubric qua GradingManagement. */
  listSubmissionAttempts(user: AuthUser, assignmentId: string, db: Prisma.TransactionClient): Promise<SubmissionAttempt[]>;
  hasOpenAttempt(classId: string, studentId?: string, db?: Prisma.TransactionClient): Promise<boolean>;
}

// Dùng cho test không cần dữ liệu Attempt. createApp mặc định dùng prismaAttemptPort (modules/attempt).
export const emptyAttemptPort: AssignmentAttemptPort = {
  listStudentAttempts: async () => [],
  listSubmittedAssignmentIds: async () => [],
  listSubmissionAttempts: async () => [],
  hasOpenAttempt: async () => false,
};
