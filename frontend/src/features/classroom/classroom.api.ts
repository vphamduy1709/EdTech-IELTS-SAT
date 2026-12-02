import { apiFetch, apiRequest, type Pagination } from "../../lib/api-client.ts";

/** DTO theo API contract v1.1.1 §6 (docs/architecture/Overall Design/API contract). */
export interface StudentClass {
  id: string;
  teacherId: string;
  name: string;
  description: string;
  targetBand: number;
  /** null: đang hoạt động; có giá trị: đã lưu trữ (chỉ đọc). */
  archivedAt: string | null;
}

export interface TeacherClass extends StudentClass {
  joinCode: string;
}

export interface SessionView {
  id: string;
  classId: string;
  className: string;
  startsAt: string;
  endsAt: string;
  meetingUrl: string;
}

/** API-06 cho Teacher owner: thêm mọi buổi học của lớp (FR-CLS-05, US-CLS-05 AC1). */
export interface TeacherClassDetail extends TeacherClass {
  sessions: SessionView[];
}

export interface ClassInput {
  name: string;
  description: string;
  targetBand: number;
}

export type ClassPatch = Partial<ClassInput>;

export interface JoinPreview {
  className: string;
  teacherName: string;
}

export interface JoinResult {
  class: StudentClass;
  enrollmentId: string;
  alreadyJoined: boolean;
}

export interface StudentRosterItem {
  studentId: string;
  fullName: string;
  joinedAt: string;
}

export interface SessionInput {
  startsAt: string;
  endsAt: string;
  meetingUrl: string;
}

export interface Page<T> {
  data: T[];
  pagination: Pagination;
}

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

function queryString(query: PageQuery) {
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

/** Header bắt buộc cho API-04/09/14; người gọi giữ nguyên key khi chưa rõ kết quả (contract §2). */
function idempotencyHeaders(key: string) {
  return { "Idempotency-Key": key };
}

const classPath = (classId: string) => `/classes/${encodeURIComponent(classId)}`;

/** API-04 */
export function createClass(input: ClassInput, key: string) {
  return required(apiFetch<TeacherClass>("/classes", { method: "POST", body: input, headers: idempotencyHeaders(key) }));
}

/** API-05: Teacher nhận TeacherClass (cả lớp đã lưu trữ); Student nhận StudentClass. */
export function listClasses(query: PageQuery = {}) {
  return list<StudentClass | TeacherClass>(`/classes${queryString(query)}`);
}

/** API-06 */
export function getClass(classId: string) {
  return required(apiFetch<StudentClass | TeacherClassDetail>(classPath(classId)));
}

/** API-07 */
export function updateClass(classId: string, input: ClassPatch) {
  return required(apiFetch<TeacherClass>(classPath(classId), { method: "PATCH", body: input }));
}

/** API-08: 204 không body. */
export async function archiveClass(classId: string): Promise<void> {
  await apiFetch<void>(`${classPath(classId)}/archive`, { method: "POST" });
}

/** API-09 */
export function regenerateJoinCode(classId: string, key: string) {
  return required(apiFetch<{ joinCode: string }>(`${classPath(classId)}/join-code`, {
    method: "POST", headers: idempotencyHeaders(key),
  }));
}

/** API-10 */
export function previewJoin(code: string) {
  return required(apiFetch<JoinPreview>("/classes/join-preview", { method: "POST", body: { code: code.trim().toUpperCase() } }));
}

/** API-11 */
export function joinClass(code: string) {
  return required(apiFetch<JoinResult>("/classes/join", { method: "POST", body: { code: code.trim().toUpperCase() } }));
}

/** API-12 */
export function listStudents(classId: string, query: PageQuery = {}) {
  return list<StudentRosterItem>(`${classPath(classId)}/students${queryString(query)}`);
}

/** API-13: 204 không body. */
export async function removeStudent(classId: string, studentId: string): Promise<void> {
  await apiFetch<void>(`${classPath(classId)}/students/${encodeURIComponent(studentId)}`, { method: "DELETE" });
}

/** API-14 */
export function createSession(classId: string, input: SessionInput, key: string) {
  return required(apiFetch<SessionView>(`${classPath(classId)}/sessions`, {
    method: "POST", body: input, headers: idempotencyHeaders(key),
  }));
}

/** API-15: buổi chưa kết thúc (gồm buổi đang diễn ra), có phân trang. */
export function listUpcomingSessions(query: PageQuery = {}) {
  return list<SessionView>(`/class-sessions/upcoming${queryString(query)}`);
}

export function isTeacherDetail(cls: StudentClass | TeacherClassDetail): cls is TeacherClassDetail {
  return "sessions" in cls;
}
