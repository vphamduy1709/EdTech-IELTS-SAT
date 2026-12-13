import type { Prisma } from "@prisma/client";

/**
 * Port để CLS hỏi trạng thái từ module khác mà không đọc bảng của module đó
 * (constitution §II: đọc liên module qua port).
 *
 * createApp nối AssignmentManagement và adapter AttemptManagement.
 */
export interface ClassroomPorts {
  /** Lớp còn bài giao chưa qua deadline (BR-CLS-02). */
  hasOpenWork(classId: string, db: Prisma.TransactionClient): Promise<boolean>;
  /** Học sinh còn Attempt chưa đóng trong lớp (BR-CLS-06). Gọi trong transaction đã khóa dòng ghi danh. */
  hasOpenAttempt(classId: string, studentId: string, db: Prisma.TransactionClient): Promise<boolean>;
}

export const defaultClassroomPorts: ClassroomPorts = {
  hasOpenWork: async () => false,
  hasOpenAttempt: async () => false,
};
