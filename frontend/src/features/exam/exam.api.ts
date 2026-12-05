import { apiFetch, apiRequest, type Pagination } from "../../lib/api-client.ts";
import type { CreateExamInput, ExamStatus, ExamSummary, SaveExamDraftInput, TeacherExam } from "./exam.types.ts";

export interface ExamPage {
  data: ExamSummary[];
  pagination: Pagination;
}

export interface ExamListQuery {
  status?: ExamStatus;
  page?: number;
  pageSize?: number;
}

async function required<T>(result: Promise<T | undefined>): Promise<T> {
  const value = await result;
  if (value === undefined) throw new Error("Phản hồi máy chủ thiếu dữ liệu. Vui lòng tải lại.");
  return value;
}

const examPath = (examId: string) => `/exams/${encodeURIComponent(examId)}`;

/** API-18: Idempotency-Key bắt buộc; người gọi giữ key khi chưa rõ kết quả (contract §2). */
export function createExam(input: CreateExamInput, key: string) {
  return required(apiFetch<TeacherExam>("/exams", { method: "POST", body: input, headers: { "Idempotency-Key": key } }));
}

/** API-19: chỉ trả ExamSummary, không có nội dung hay đáp án. */
export async function listExams(query: ExamListQuery = {}): Promise<ExamPage> {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) params.set(name, String(value));
  }
  const text = params.toString();
  const response = await required(apiRequest<ExamSummary[]>(`/exams${text ? `?${text}` : ""}`));
  if (!response.pagination) throw new Error("Phản hồi danh sách thiếu thông tin phân trang.");
  return { data: response.data, pagination: response.pagination };
}

/** API-20: cây đề kèm đáp án, chỉ Teacher sở hữu đề. */
export function getExam(examId: string) {
  return required(apiFetch<TeacherExam>(examPath(examId)));
}

/** API-21: thay toàn bộ cây nháp; server đánh lại số câu. */
export function saveDraft(examId: string, input: SaveExamDraftInput) {
  return required(apiFetch<TeacherExam>(`${examPath(examId)}/draft`, { method: "PUT", body: input }));
}

/** API-22: 422 EXAM_INVALID kèm details[].path trỏ tới câu lỗi. */
export function publishExam(examId: string) {
  return required(apiFetch<TeacherExam>(`${examPath(examId)}/publish`, { method: "POST" }));
}

/** API-23: chỉ sửa tiêu đề, dùng được cả khi đề đã khóa. */
export function updateTitle(examId: string, title: string) {
  return required(apiFetch<TeacherExam>(`${examPath(examId)}/title`, { method: "PATCH", body: { title } }));
}
