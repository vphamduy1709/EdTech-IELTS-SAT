import { apiFetch, apiRequest } from "../../lib/api-client.ts";
import { listClasses, type Page, type PageQuery, type TeacherClass } from "../classroom/classroom.api.ts";

export interface AssignmentInput {
  classId: string;
  examId: string;
  opensAt: string;
  deadline: string;
  durationMinutes: number;
}

export type ExamSkill = "READING" | "WRITING";

export interface TeacherAssignment extends AssignmentInput {
  id: string;
  createdAt: string;
  title: string;
  skill: ExamSkill;
}

export interface StudentAssignment extends TeacherAssignment {
  status: "NOT_OPEN" | "OPEN" | "SUBMITTED" | "GRADED" | "OVERDUE";
  attemptId: string | null;
  canStartOrResume: boolean;
  serverNow: string;
}

export interface SubmissionRow {
  studentId: string;
  fullName: string;
  attemptId: string | null;
  status: "NOT_SUBMITTED" | "SUBMITTED";
  submittedAt: string | null;
  band: number | null;
  gradeStatus: "DRAFT" | "PUBLISHED" | null;
}

interface ExamSummary {
  examId: string;
  title: string;
  skill: ExamSkill;
  status: "PUBLISHED" | "DRAFT";
}

async function requiredData<T>(request: Promise<T | undefined>): Promise<T> {
  const data = await request;
  if (data === undefined) throw new Error("Phản hồi máy chủ thiếu dữ liệu.");
  return data;
}

async function pageRequest<T>(path: string, query: PageQuery & { classId?: string; status?: string }): Promise<Page<T>> {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) search.set(name, String(value));
  }
  const response = await apiRequest<T[]>(`${path}?${search.toString()}`);
  if (!Array.isArray(response?.data) || !response.pagination) {
    throw new Error("Phản hồi máy chủ thiếu dữ liệu phân trang.");
  }
  return { data: response.data, pagination: response.pagination };
}

export function createAssignment(input: AssignmentInput, key: string) {
  return requiredData(apiFetch<TeacherAssignment>("/assignments", {
    method: "POST",
    body: input,
    headers: { "Idempotency-Key": key },
  }));
}

export function listAssignments<T extends TeacherAssignment>(query: PageQuery & { classId?: string }) {
  return pageRequest<T>("/assignments", query);
}

export function getAssignment<T extends TeacherAssignment>(id: string) {
  return requiredData(apiFetch<T>(`/assignments/${encodeURIComponent(id)}`));
}

export function listSubmissions(id: string, query: PageQuery) {
  return pageRequest<SubmissionRow>(`/assignments/${encodeURIComponent(id)}/submissions`, query);
}

/** Bộ chọn lấy đủ options từ các trang server, không giới hạn ở trang đầu. */
async function collectOptions<T>(loadPage: (page: number) => Promise<Page<T>>) {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const result = await loadPage(page);
    items.push(...result.data);
    if (result.data.length === 0 || page * result.pagination.pageSize >= result.pagination.total) return items;
  }
}

export async function listTeacherClasses() {
  const classes = await collectOptions((page) => listClasses({ page, pageSize: 100 }));
  return classes.filter((cls): cls is TeacherClass => "joinCode" in cls);
}

export function listStudentClasses() {
  return collectOptions((page) => listClasses({ page, pageSize: 100 }));
}

export async function listPublishedExams() {
  const exams = await collectOptions((page) => pageRequest<ExamSummary>("/exams", { page, pageSize: 100, status: "PUBLISHED" }));
  return exams.filter(({ status }) => status === "PUBLISHED");
}
