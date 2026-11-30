/**
 * Port để CLS hỏi trạng thái từ module khác mà không đọc bảng của module đó
 * (constitution §II: đọc liên module qua port).
 *
 * Mặc định trả false vì bảng assignments/attempts chưa có ở Sprint 1.
 * TODO(T-020/T-027): nối vào AssignmentModule và AttemptModule khi hai module này được làm.
 */
export interface ClassroomPorts {
  /** Lớp còn bài giao chưa qua deadline (BR-CLS-02). */
  hasOpenWork(classId: string): Promise<boolean>;
  /** Học sinh còn Attempt chưa đóng trong lớp (BR-CLS-06). */
  hasOpenAttempt(classId: string, studentId: string): Promise<boolean>;
}

export const defaultClassroomPorts: ClassroomPorts = {
  hasOpenWork: async () => false,
  hasOpenAttempt: async () => false,
};
