import { z } from "zod";
import type { ErrorDetail } from "../../shared/http/errors.js";

const utc = z.iso.datetime().transform((value) => new Date(value).toISOString());
const uuid = z.uuid().transform((value) => value.toLowerCase());

export const assignmentQuerySchema = z.object({ classId: uuid.optional() });
// AC: AC2-US-ASG-01
export const createAssignmentSchema = z.strictObject({
  classId: uuid,
  examId: uuid,
  opensAt: utc,
  deadline: utc,
  // Giá trị phải lưu được vào PostgreSQL integer.
  durationMinutes: z.number().int().min(1).max(2_147_483_647),
}).refine(({ opensAt, deadline }) => new Date(deadline) > new Date(opensAt), {
  path: ["deadline"],
  message: "Hạn nộp phải sau thời điểm mở.",
});

export type AssignmentInput = z.infer<typeof createAssignmentSchema>;

export function assignmentErrorCode(details: ErrorDetail[]) {
  const windowFields = ["/opensAt", "/deadline", "/durationMinutes"];
  if (details.every(({ path }) => path !== undefined && windowFields.includes(path))) {
    return "INVALID_ASSIGNMENT_WINDOW";
  }
}
