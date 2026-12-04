import { z } from "zod";

const localDateTime = z.string().refine((value) => Number.isFinite(Date.parse(value)), "Chọn thời điểm hợp lệ.");

export const assignmentFormSchema = z.object({
  classId: z.uuid("Chọn lớp đang hoạt động."),
  examId: z.uuid("Chọn một đề đã xuất bản."),
  opensAt: localDateTime,
  deadline: localDateTime,
  durationMinutes: z.string()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 2_147_483_647,
      "Nhập số phút nguyên dương trong giới hạn cho phép.")
    .transform(Number),
}).refine(({ opensAt, deadline }) => Date.parse(deadline) > Date.parse(opensAt), {
  path: ["deadline"],
  message: "Hạn nộp phải sau thời điểm mở.",
}).transform((values) => ({
  ...values,
  opensAt: new Date(values.opensAt).toISOString(),
  deadline: new Date(values.deadline).toISOString(),
}));

export type AssignmentFormValues = z.input<typeof assignmentFormSchema>;
