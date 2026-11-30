import { apiFetch, apiRequest, type Pagination } from "../../lib/api-client.ts";

/** DTO thực tế của T-016 tại 9d5836c; xem docs/architecture/classroom-api-contract.md. */
export interface Classroom {
  id: string;
  name: string;
  description: string | null;
  targetBand: number | null;
  status: "active" | "archived";
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Chỉ response Teacher có mã. */
  joinCode?: string;
}

export interface CreateClassInput {
  name: string;
  description?: string;
  targetBand?: number | null;
}

export interface UpdateClassInput {
  name?: string;
  description?: string | null;
  targetBand?: number | null;
}

export interface JoinPreview {
  classId: string;
  className: string;
  teacherName: string;
}

export interface JoinResult {
  classId: string;
  created: boolean;
  alreadyJoined: boolean;
}

export interface StudentRosterItem {
  studentId: string;
  fullName: string;
  email: string;
  joinedAt: string;
}

export interface CreateSessionInput {
  title?: string;
  startsAt: string;
  endsAt: string;
  meetingUrl: string;
}

export interface ClassSession extends Omit<CreateSessionInput, "title"> {
  id: string;
  classId: string;
  title: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpcomingSession extends Omit<ClassSession, "createdBy" | "createdAt" | "updatedAt"> {
  className: string;
}

export interface Page<T> {
  data: T[];
  pagination: Pagination;
}

interface PageQuery {
  page?: number;
  pageSize?: number;
}

function queryString(query: PageQuery & { status?: Classroom["status"] }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const queryText = params.toString();
  return queryText ? `?${queryText}` : "";
}

async function required<T>(result: Promise<T | undefined>): Promise<T> {
  const value = await result;
  if (value === undefined) throw new Error("Phản hồi máy chủ thiếu dữ liệu. Vui lòng tải lại.");
  return value;
}

async function list<T>(path: string): Promise<Page<T>> {
  const response = await required(apiRequest<T[]>(path));
  if (!response.pagination) throw new Error("Phản hồi danh sách thiếu thông tin phân trang.");
  return { data: response.data, pagination: response.pagination };
}

// Gửi theo baseline; backend T-016 hiện chưa xử lý key. Không tự động retry mutation.
function idempotencyHeaders(key: string) {
  return { "Idempotency-Key": key };
}

/** API-04 */
export function createClass(input: CreateClassInput, key: string = crypto.randomUUID()) {
  return required(apiFetch<Classroom>("/classes", {
    method: "POST", body: input, headers: idempotencyHeaders(key),
  }));
}

/** API-05 */
export function listClasses(query: PageQuery & { status?: Classroom["status"] } = {}) {
  return list<Classroom>(`/classes${queryString(query)}`);
}

/** API-06 */
export function getClass(classId: string) {
  return required(apiFetch<Classroom>(`/classes/${encodeURIComponent(classId)}`));
}

/** API-07 */
export function updateClass(classId: string, input: UpdateClassInput) {
  return required(apiFetch<Classroom>(`/classes/${encodeURIComponent(classId)}`, { method: "PATCH", body: input }));
}

/** API-08 */
export function archiveClass(classId: string) {
  return required(apiFetch<Classroom>(`/classes/${encodeURIComponent(classId)}/archive`, { method: "POST" }));
}

/** API-09 */
export function regenerateJoinCode(classId: string, key: string = crypto.randomUUID()) {
  return required(apiFetch<Classroom>(`/classes/${encodeURIComponent(classId)}/join-code`, {
    method: "POST", headers: idempotencyHeaders(key),
  }));
}

/** API-10 */
export function previewJoin(joinCode: string) {
  return required(apiFetch<JoinPreview>("/classes/join-preview", { method: "POST", body: { joinCode: joinCode.trim().toUpperCase() } }));
}

/** API-11 */
export function joinClass(joinCode: string) {
  return required(apiFetch<JoinResult>("/classes/join", { method: "POST", body: { joinCode: joinCode.trim().toUpperCase() } }));
}

/** API-12 */
export function listStudents(classId: string, query: PageQuery = {}) {
  return list<StudentRosterItem>(`/classes/${encodeURIComponent(classId)}/students${queryString(query)}`);
}

/** API-13: 204 không có JSON body. */
export async function removeStudent(classId: string, studentId: string): Promise<void> {
  await apiFetch<void>(`/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`, { method: "DELETE" });
}

/** API-14 */
export function createSession(classId: string, input: CreateSessionInput, key: string = crypto.randomUUID()) {
  return required(apiFetch<ClassSession>(`/classes/${encodeURIComponent(classId)}/sessions`, {
    method: "POST", body: input, headers: idempotencyHeaders(key),
  }));
}

/** API-15 hiện trả mảng không phân trang; gồm cả buổi đang diễn ra. */
export function listUpcomingSessions() {
  return required(apiFetch<UpcomingSession[]>("/class-sessions/upcoming"));
}
