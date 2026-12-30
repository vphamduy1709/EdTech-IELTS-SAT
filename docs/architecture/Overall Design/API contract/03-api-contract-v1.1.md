# API Contract — Nền tảng luyện thi IELTS (MVP)

| Thuộc tính | Giá trị |
|---|---|
| Document ID | AC-03 |
| Version | 1.1.1 — Draft for review (bổ sung 01/12/2026, xem change log §1) |
| Ngày | 26/11/2026 |
| Nguồn yêu cầu duy nhất | `EdTech Ielts & SAT final cuoi cung .docx` (97 trang) |
| Baseline | SA-01 v1.2 đã duyệt; ERD v1 trong description |
| Companion | `03-api-contract-v1.1.openapi.yaml`; `03-endpoint-registry-v1.1.csv` |
| Class Diagram | Ngoài phạm vi; tên method nội bộ là handoff, chưa xác nhận với tài liệu của thành viên khác |

## 1. Scope và change log
Giữ 44 API-ID và method/path, 35 MUST + 9 SHOULD, 8 API group, 11 component, 10 frontend subcomponent. 43 FR (35 MUST/8 SHOULD), 18 NFR (13 MUST/5 SHOULD). FR-TAKE-07 chuyển sang recovery; NFR-REL-03 MUST được bổ sung. API-28 đổi operationId thành startOrResume; API-25/26/39 đổi canStartOrResume; API-28..31 thay wire protocol. Auth role theo org_members; DB state và band_scales theo ERD. Không thêm tenant admin, deadline extension, grade correction, upload/media, AI parser, SAT hoặc endpoint nội bộ. Không chỉnh baseline cũ. SRS trang 9–14, UC-06 trang 16/51–52, BR-TAKE-04/06 trang 35, ERD §2–12. UC-05 metadata lệch trong nguồn: giữ Teacher ASG, UC-06 Student TAKE như SA ASM-26.

**Change log v1.1.1 (01/12/2026).** Giữ nguyên 44 API-ID, method/path, operationId. Bổ sung theo yêu cầu trong repo:
1. API-28: 401 `REAUTH_REQUIRED` khi bắt đầu Attempt mới mà phiên còn ít hơn thời lượng làm bài + 30 giây (NFR-SEC-01, BR-AUTH-05, FRD §2.3, UC-01 B2b).
2. `SessionView.className` bắt buộc (US-CLS-06 AC1, US-DSH-01 AC1); API-15 trả buổi học chưa kết thúc (`endsAt > serverNow`) để Student mở link khi buổi đã bắt đầu (FR-CLS-06, UC-03 bước 5).
3. API-06: Teacher owner nhận thêm `sessions` của lớp (schema `TeacherClassDetail`) để xem lịch buổi học của lớp (FR-CLS-05, US-CLS-05 AC1).
4. API-36, §7.2, §7.3, T-API-12: đáp án và đúng/sai từng câu chỉ trả sau `deadline + 30s` ân hạn (FR-GRD-06, NFR-SEC-02, BR-GRD-02).
5. Idempotency: thêm bảng `idempotency_keys` để lưu và replay `Idempotency-Key`/`operationKey` (§2, §7.4, §9).
6. Đồng bộ 02/12/2026: ví dụ 201 của API-04 khớp request (`archivedAt: null`); buổi học không có title; trạng thái sequence của 44 endpoint trong YAML/registry khớp `04-endpoint-sequence-coverage-v1.1.csv` (đã phủ bởi Sequence Diagram v1.1).

## 2. Conventions và HTTP security
- `/api/v1`, same-origin HTTPS, UTF-8 JSON, UUID, camelCase, UPPER_SNAKE_CASE enums; timestamps ISO 8601 UTC, hiển thị theo organizations.timezone. PostgreSQL là nguồn giờ duy nhất. Không tin org/role/user ID từ body. Guest không là DB role; Teacher/Student lấy từ active membership org mặc định. Check org xuyên quan hệ cha, role và ownership trên mọi request; 403 role sai, 404 ngoài scope. Không trả raw DB entity.
- Cookie `session=<opaque>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`; token hash, expiry tuyệt đối 24h, revoke logout. Mutation kể cả Guest: exact trusted Origin, reject thiếu/null/sai; no CORS wildcard. API Cache-Control:no-store; local safe snapshot riêng org/user/attempt; không cache key, token, điểm nháp. Reauth đúng user sau expiry giữ bản local; logout chủ động cảnh báo/flush rồi xóa. Không endpoint refresh/me. Bắt đầu Attempt mới cần phiên còn ít nhất durationMinutes + 30s, nếu không API-28 trả 401 REAUTH_REQUIRED (NFR-SEC-01, BR-AUTH-05).
- Success `{ "data": ... }`; list có `pagination:{page,pageSize,total}`, default 1/50, max pageSize 100; authorization/filter trước pagination, stable sort theo field nghiệp vụ + ID, page ngoài phạm vi mảng rỗng. Nested aggregate/CSV không phân trang. 204 no body; CSV UTF-8, Content-Disposition attachment. Error `{ "error": { "code": "...", "message": "...", "details": [] } }`; details JSON Pointer, không log/echo secret. Unknown fields reject; body max 4 MiB, 413; name/title max 255, password 8–1024 khi register; JSON sai/media sai 400; validation 422. Join code normalize trim/uppercase, generated excludes 0/O/1/I/L; 429 Retry-After, backoff; không tạo key mới nếu outcome chưa rõ. Feature disabled 404 sau auth; Matching Headings disabled 422. Các giới hạn là assumption từ baseline cũ.
- Idempotency body operationKey cho API-28/29/30/37; header Idempotency-Key cho API-04/09/14/18/24/34. Scope org/user/operation/resource, canonical payload hash, same key khác payload 409. Recheck quyền; API-28 retry trả snapshot hiện thời với giờ/anchor mới (201 chỉ lần tạo, 200 nếu resume); API-29 ACK phản ánh outcome đã ghi và canonical mới nhất nếu retry còn hợp lệ, không ghi lại; API-30 replay outcome đã commit nếu còn quyền. v1.1.1: key được lưu bền vững trong bảng `idempotency_keys` (bổ sung ngoài 24 bảng ERD v1 theo quyết định nhóm 01/12/2026): scope org/user/operation/resource, hash payload chuẩn hóa, status + body của response thành công, ghi trong cùng transaction với mutation; request trùng key chờ transaction trước commit rồi nhận lại đúng response đó. Journal sequence/receipt cho từng change (clientId/clientSeq của API-29/30) vẫn chưa có bảng (ASM-24). Unique/FK/status/lock chống lặp mutation tối thiểu; không replay token session.

## 3. Error contract
HTTP codes và mã lỗi từng endpoint được sinh từ YAML ở §5. Lỗi per-change trong 200 khác lỗi toàn request: malformed/auth/closed/grace expired/idempotency conflict reject toàn request; lỗi row riêng trả outcome REJECTED, không silently truncate. 503 khi thiếu cấu hình band hoặc dịch vụ hệ thống; UI status trước retry submit. 401 expiry không đồng nghĩa xóa bài.

## 4. Endpoint registry (canonical for Sequence Diagram)
| ID | Method / full path | operationId | Actor | Priority | FR |
|---|---|---|---|---|---|
| API-01 | `POST /api/v1/auth/register` | `register` | Guest | MUST | FR-AUTH-01 |
| API-02 | `POST /api/v1/auth/login` | `login` | Guest | MUST | FR-AUTH-02 |
| API-03 | `POST /api/v1/auth/logout` | `logout` | Teacher / Student | MUST | FR-AUTH-02 |
| API-04 | `POST /api/v1/classes` | `createClass` | Teacher | MUST | FR-CLS-01 |
| API-05 | `GET /api/v1/classes` | `listClasses` | Teacher / Student | MUST | FR-CLS-01, FR-CLS-03 |
| API-06 | `GET /api/v1/classes/{classId}` | `getClass` | Teacher / Student | MUST | FR-CLS-01, FR-CLS-03, FR-CLS-05 |
| API-07 | `PATCH /api/v1/classes/{classId}` | `updateClass` | Teacher | MUST | FR-CLS-01 |
| API-08 | `POST /api/v1/classes/{classId}/archive` | `archiveClass` | Teacher | MUST | FR-CLS-01 |
| API-09 | `POST /api/v1/classes/{classId}/join-code` | `regenerateJoinCode` | Teacher | MUST | FR-CLS-02 |
| API-10 | `POST /api/v1/classes/join-preview` | `previewJoin` | Student | MUST | FR-CLS-03 |
| API-11 | `POST /api/v1/classes/join` | `joinClass` | Student | MUST | FR-CLS-03 |
| API-12 | `GET /api/v1/classes/{classId}/students` | `listStudents` | Teacher | MUST | FR-CLS-04 |
| API-13 | `DELETE /api/v1/classes/{classId}/students/{studentId}` | `removeStudent` | Teacher | MUST | FR-CLS-04 |
| API-14 | `POST /api/v1/classes/{classId}/sessions` | `createSession` | Teacher | MUST | FR-CLS-05 |
| API-15 | `GET /api/v1/class-sessions/upcoming` | `listUpcomingSessions` | Student | MUST | FR-CLS-06 |
| API-16 | `PUT /api/v1/class-sessions/{sessionId}/students/{studentId}/note` | `saveSessionNote` | Teacher | SHOULD | FR-CLS-07 |
| API-17 | `GET /api/v1/class-sessions/{sessionId}/note` | `getSessionNote` | Student | SHOULD | FR-CLS-07 |
| API-18 | `POST /api/v1/exams` | `createExam` | Teacher | MUST | FR-EXM-01, FR-EXM-03 |
| API-19 | `GET /api/v1/exams` | `listExams` | Teacher | MUST | FR-EXM-04 |
| API-20 | `GET /api/v1/exams/{examId}` | `getExam` | Teacher | MUST | FR-EXM-01, FR-EXM-02, FR-EXM-03 |
| API-21 | `PUT /api/v1/exams/{examId}/draft` | `saveDraft` | Teacher | MUST | FR-EXM-01, FR-EXM-02, FR-EXM-03, FR-EXM-04, FR-EXM-05, FR-EXM-06 |
| API-22 | `POST /api/v1/exams/{examId}/publish` | `publishExam` | Teacher | MUST | FR-EXM-04, FR-EXM-06 |
| API-23 | `PATCH /api/v1/exams/{examId}/title` | `updateTitle` | Teacher | MUST | FR-EXM-04 |
| API-24 | `POST /api/v1/assignments` | `createAssignment` | Teacher | MUST | FR-ASG-01 |
| API-25 | `GET /api/v1/assignments` | `listAssignments` | Teacher / Student | MUST | FR-ASG-03, FR-ASG-04 |
| API-26 | `GET /api/v1/assignments/{assignmentId}` | `getAssignment` | Teacher / Student | MUST | FR-ASG-02, FR-ASG-03 |
| API-27 | `GET /api/v1/assignments/{assignmentId}/submissions` | `listSubmissions` | Teacher | MUST | FR-ASG-04 |
| API-28 | `POST /api/v1/assignments/{assignmentId}/attempts` | `startOrResume` | Student | MUST | FR-TAKE-01, FR-TAKE-04, FR-TAKE-07, FR-ASG-02 |
| API-29 | `POST /api/v1/attempts/{attemptId}/sync` | `syncAnswers` | Student | MUST | FR-TAKE-06, FR-TAKE-10, FR-TAKE-07 |
| API-30 | `POST /api/v1/attempts/{attemptId}/submit` | `submitAttempt` | Student | MUST | FR-TAKE-08, FR-TAKE-09, FR-GRD-01, FR-TAKE-07 |
| API-31 | `GET /api/v1/attempts/{attemptId}/status` | `getAttemptStatus` | Student | MUST | FR-TAKE-04, FR-TAKE-09, FR-TAKE-07 |
| API-32 | `GET /api/v1/attempts/{attemptId}/writing-work` | `getWritingWork` | Teacher | MUST | FR-GRD-02, FR-GRD-03 |
| API-33 | `PUT /api/v1/attempts/{attemptId}/writing-grade/draft` | `saveWritingDraft` | Teacher | MUST | FR-GRD-03, FR-GRD-04, FR-GRD-05 |
| API-34 | `POST /api/v1/attempts/{attemptId}/writing-grade/publish` | `publishWritingGrade` | Teacher | MUST | FR-GRD-03, FR-GRD-04, FR-GRD-05 |
| API-35 | `GET /api/v1/attempts/{attemptId}/result` | `getStudentResult` | Student | MUST | FR-GRD-01, FR-GRD-05 |
| API-36 | `GET /api/v1/attempts/{attemptId}/reading-review` | `getReadingReview` | Student | MUST | FR-GRD-06 |
| API-37 | `POST /api/v1/attempts/{attemptId}/ai-suggestions` | `requestSuggestion` | Teacher | SHOULD | FR-GRD-07 |
| API-38 | `GET /api/v1/ai-suggestions/{jobId}` | `getSuggestionStatus` | Teacher | SHOULD | FR-GRD-07 |
| API-39 | `GET /api/v1/dashboard/student-home` | `getStudentHome` | Student | MUST | FR-DSH-01 |
| API-40 | `GET /api/v1/classes/{classId}/dashboard` | `getClassDashboard` | Teacher | SHOULD | FR-DSH-02 |
| API-41 | `GET /api/v1/dashboard/students/{studentId}/progress` | `getStudentProgress` | Teacher / Student | SHOULD | FR-DSH-03 |
| API-42 | `GET /api/v1/classes/{classId}/scores.csv` | `exportClassScores` | Teacher | SHOULD | FR-DSH-04 |
| API-43 | `GET /api/v1/notifications` | `listNotifications` | Student | SHOULD | FR-NTF-01, FR-NTF-02 |
| API-44 | `POST /api/v1/notifications/{notificationId}/read` | `markRead` | Student | SHOULD | FR-NTF-01, FR-NTF-02 |

## 5. Endpoint details
Các ví dụ độc lập, không phải chuỗi request chạy liên tục; token ví dụ không dùng thực tế. Schema đầy đủ §6/YAML. Tên controller/service là mapping đề xuất để phối hợp, không khẳng định trùng Class Diagram mới.

### API-01 — `POST /api/v1/auth/register` — `register` (MUST)

**Frontend → controller → service:** `AuthUI.register()` → `AuthApi.register()` → `AuthService.register()`.

**Actor:** Guest. **Trace:** FR-AUTH-01.

Guest; trim tên/email; email unique lower(email); password ≥8; tạo users + org_members active (org mặc định) + auth_sessions trong một transaction. Role chỉ TEACHER/STUDENT; trả role từ membership, organizationId/timezone; Set-Cookie 24h; không nhận orgId từ body.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `RegisterInput`
```json
{
  "fullName": "Nguyen Van A",
  "email": "student@example.test",
  "password": "example-password-123",
  "role": "STUDENT"
}
```

**201 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AuthResult"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "user": {
      "id": "10000000-0000-4000-8000-000000000002",
      "fullName": "Nguyen Van A",
      "email": "student@example.test",
      "role": "STUDENT",
      "organizationId": "10000000-0000-4000-8000-000000000099",
      "timezone": "Asia/Ho_Chi_Minh"
    },
    "expiresAt": "2026-12-09T13:00:00Z"
  }
}
```
Headers: `Set-Cookie`, `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `403` CSRF_REJECTED; `409` EMAIL_IN_USE; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-02 — `POST /api/v1/auth/login` — `login` (MUST)

**Frontend → controller → service:** `AuthUI.login()` → `AuthApi.login()` → `AuthService.login()`.

**Actor:** Guest. **Trace:** FR-AUTH-02.

Guest; lỗi chung email/password sai; resolve active membership của org mặc định, hash session token, cookie 24h. Trả role từ membership; sau 401 reauth đúng user/org để resume Attempt, không cấp lại thời lượng.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `LoginInput`
```json
{
  "email": "student@example.test",
  "password": "example-password-123"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AuthResult"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "user": {
      "id": "10000000-0000-4000-8000-000000000002",
      "fullName": "Nguyen Van A",
      "email": "student@example.test",
      "role": "STUDENT",
      "organizationId": "10000000-0000-4000-8000-000000000099",
      "timezone": "Asia/Ho_Chi_Minh"
    },
    "expiresAt": "2026-12-09T13:00:00Z"
  }
}
```
Headers: `Set-Cookie`, `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` INVALID_CREDENTIALS; `403` CSRF_REJECTED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-03 — `POST /api/v1/auth/logout` — `logout` (MUST)

**Frontend → controller → service:** `AuthUI.logout()` → `AuthApi.logout()` → `AuthService.logout()`.

**Actor:** Teacher / Student. **Trace:** FR-AUTH-02.

Teacher/Student; revoke auth_sessions và clear cookie; UI cảnh báo pending, best-effort flush rồi xóa cache/draft cá nhân khi logout chủ động. Session hết hạn không phải logout chủ động: giữ local draft cô lập cho reauth đúng user/org.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**204 — No content**
Headers: `Set-Cookie`, `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-04 — `POST /api/v1/classes` — `createClass` (MUST)

**Frontend → controller → service:** `ClassUI.createClass()` → `ClassApi.createClass()` → `ClassService.createClass()`.

**Actor:** Teacher. **Trace:** FR-CLS-01.

Teacher

teacherId từ Principal; sinh mã 6 ký tự duy nhất; targetBand 0–9 bước 0.5.

ERD/SA v1.2: Sinh mã 6 ký tự uppercase, loại 0/O/1/I/L, unique; owner_id=principal.userId; org_id=principal.organizationId.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `ClassInput`
```json
{
  "name": "IELTS 7.0",
  "description": "Practice class",
  "targetBand": 7
}
```

**201 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherClass"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "teacherId": "10000000-0000-4000-8000-000000000001",
    "name": "IELTS 7.0",
    "description": "Practice class",
    "targetBand": 7,
    "archivedAt": null,
    "joinCode": "K7Q2PA"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-05 — `GET /api/v1/classes` — `listClasses` (MUST)

**Frontend → controller → service:** `ClassUI.listClasses()`; `AssignmentUI.loadClassOptions()` (Teacher) → `ClassApi.listClasses()` → `ClassService.listClasses()`.

**Actor:** Teacher / Student. **Trace:** FR-CLS-01, FR-CLS-03.

Teacher: lớp sở hữu; Student: membership active, lớp active

Teacher có lớp archive; Student không nhận joinCode hoặc roster; dùng làm selector cho AssignmentUI.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/ClassView"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-06 — `GET /api/v1/classes/{classId}` — `getClass` (MUST)

**Frontend → controller → service:** `ClassUI.getClass()` → `ClassApi.getClass()` → `ClassService.getClass()`.

**Actor:** Teacher / Student. **Trace:** FR-CLS-01, FR-CLS-03, FR-CLS-05.

Teacher owner hoặc Student member còn quyền lịch sử

Archive chỉ đọc; Student bị remove mất quyền; không trả joinCode cho Student. Teacher owner nhận thêm `sessions`: mọi buổi học của lớp, order startsAt tăng dần rồi id, không phân trang (nested aggregate), để xem lịch buổi học của lớp (FR-CLS-05, US-CLS-05 AC1). Student không nhận `sessions`.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/ClassDetailView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "teacherId": "10000000-0000-4000-8000-000000000001",
    "name": "IELTS 7.0",
    "description": "",
    "targetBand": 6.5,
    "archivedAt": "2026-12-08T13:00:00Z"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-07 — `PATCH /api/v1/classes/{classId}` — `updateClass` (MUST)

**Frontend → controller → service:** `ClassUI.updateClass()` → `ClassApi.updateClass()` → `ClassService.updateClass()`.

**Actor:** Teacher. **Trace:** FR-CLS-01.

Teacher owner; active

Chỉ name/description/targetBand; không thay owner/code/archive qua PATCH.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `ClassPatch`
```json
{
  "targetBand": 7
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherClass"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "teacherId": "10000000-0000-4000-8000-000000000001",
    "name": "IELTS 7.0",
    "description": "",
    "targetBand": 6.5,
    "archivedAt": "2026-12-08T13:00:00Z",
    "joinCode": "K7Q2PA"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` CLASS_ARCHIVED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-08 — `POST /api/v1/classes/{classId}/archive` — `archiveClass` (MUST)

**Frontend → controller → service:** `ClassUI.archiveClass()` → `ClassApi.archiveClass()` → `ClassService.archiveClass()`.

**Actor:** Teacher. **Trace:** FR-CLS-01.

Teacher owner

Giữ lịch sử; vô hiệu mã join; chặn khi còn Assignment chưa qua deadline hoặc Attempt chưa finalize; lặp archive trả 204.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**204 — No content**
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` CLASS_BUSY; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-09 — `POST /api/v1/classes/{classId}/join-code` — `regenerateJoinCode` (MUST)

**Frontend → controller → service:** `ClassUI.regenerateJoinCode()` → `ClassApi.regenerateJoinCode()` → `ClassService.regenerateJoinCode()`.

**Actor:** Teacher. **Trace:** FR-CLS-02.

Teacher owner; active

Atomic; mã mới khác mã cũ, mã cũ vô hiệu, không ảnh hưởng Enrollment.

ERD/SA v1.2: Sinh mã mới cùng alphabet, audit_logs cùng transaction, mã cũ vô hiệu.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/JoinCodeResult"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "joinCode": "K7Q2PA"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; CLASS_ARCHIVED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-10 — `POST /api/v1/classes/join-preview` — `previewJoin` (MUST)

**Frontend → controller → service:** `ClassUI.previewJoin()` → `ClassApi.previewJoin()` → `ClassService.previewJoin()`.

**Actor:** Student. **Trace:** FR-CLS-03.

Student

Chỉ trả tên lớp/Teacher; mã trim/uppercase; mã sai/archived không phân biệt; rate limit.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `JoinCodeInput`
```json
{
  "code": "K7Q2PA"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/JoinPreview"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "className": "IELTS 7.0",
    "teacherName": "Nguyen Van A"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; INVALID_JOIN_CODE; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-11 — `POST /api/v1/classes/join` — `joinClass` (MUST)

**Frontend → controller → service:** `ClassUI.joinClass()` → `ClassApi.joinClass()` → `ClassService.joinClass()`.

**Actor:** Student. **Trace:** FR-CLS-03.

Student

Recheck mã và class active tại commit; unique enrollment; đã tham gia trả alreadyJoined=true; rejoin kích hoạt lại và giữ lịch sử.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `JoinCodeInput`
```json
{
  "code": "K7Q2PA"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/JoinResult"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "class": {
      "id": "10000000-0000-4000-8000-000000000001",
      "teacherId": "10000000-0000-4000-8000-000000000001",
      "name": "IELTS 7.0",
      "description": "",
      "targetBand": 6.5,
      "archivedAt": "2026-12-08T13:00:00Z"
    },
    "enrollmentId": "10000000-0000-4000-8000-000000000001",
    "alreadyJoined": false
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; INVALID_JOIN_CODE; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-12 — `GET /api/v1/classes/{classId}/students` — `listStudents` (MUST)

**Frontend → controller → service:** `ClassUI.listStudents()` → `ClassApi.listStudents()` → `ClassService.listStudents()`.

**Actor:** Teacher. **Trace:** FR-CLS-04.

Teacher owner

Chỉ roster active; lịch sử nộp qua listSubmissions; không trả email/mật khẩu.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/StudentRosterItem"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-13 — `DELETE /api/v1/classes/{classId}/students/{studentId}` — `removeStudent` (MUST)

**Frontend → controller → service:** `ClassUI.removeStudent()` → `ClassApi.removeStudent()` → `ClassService.removeStudent()`.

**Actor:** Teacher. **Trace:** FR-CLS-04.

Teacher owner; Student thuộc lớp

UI xác nhận; inactivate Enrollment; giữ điểm; chặn nếu Student có Attempt chưa finalize; đã inactive trả 204.

ERD/SA v1.2: Soft remove enrollments.removed_at/removed_by; audit cùng transaction. Chặn unfinalized Attempt; giữ lịch sử điểm, thu hồi quyền Student.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `studentId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**204 — No content**
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` ACTIVE_ATTEMPT_EXISTS; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-14 — `POST /api/v1/classes/{classId}/sessions` — `createSession` (MUST)

**Frontend → controller → service:** `ClassUI.createSession()` → `ClassApi.createSession()` → `ClassService.createSession()`.

**Actor:** Teacher. **Trace:** FR-CLS-05.

Teacher owner; active

endsAt > startsAt; URL HTTP(S) hợp lệ, link dán tay; không tích hợp Meet/Zoom.

ERD/SA v1.2: Lưu class_sessions.starts_at/ends_at timestamptz; buổi học không có title (không có cột trong DB, không có field trên wire).

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `SessionInput`
```json
{
  "startsAt": "2026-12-08T13:00:00Z",
  "endsAt": "2026-12-08T14:00:00Z",
  "meetingUrl": "https://meet.google.com/example"
}
```

**201 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/SessionView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "classId": "10000000-0000-4000-8000-000000000001",
    "className": "IELTS 7.0",
    "startsAt": "2026-12-08T13:00:00Z",
    "endsAt": "2026-12-08T14:00:00Z",
    "meetingUrl": "https://meet.google.com/example"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; CLASS_ARCHIVED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; INVALID_SESSION_TIME; INVALID_MEETING_URL; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-15 — `GET /api/v1/class-sessions/upcoming` — `listUpcomingSessions` (MUST)

**Frontend → controller → service:** `ClassUI.listUpcomingSessions()` → `ClassApi.listUpcomingSessions()` → `ClassService.listUpcomingSessions()`.

**Actor:** Student. **Trace:** FR-CLS-06.

Student; active memberships

Buổi học chưa kết thúc (endsAt > serverNow; buổi đang diễn ra vẫn hiện để Student bấm link, UC-03 bước 5), order startsAt tăng dần rồi id; mỗi dòng có className (US-CLS-06 AC1); không gọi API họp.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/SessionView"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-16 — `PUT /api/v1/class-sessions/{sessionId}/students/{studentId}/note` — `saveSessionNote` (SHOULD)

**Frontend → controller → service:** `ClassUI.saveSessionNote()` → `ClassApi.saveSessionNote()` → `ClassService.saveSessionNote()`.

**Actor:** Teacher. **Trace:** FR-CLS-07.

Teacher owner của lớp buổi học; Student đã thuộc lớp tại buổi học

Chỉ sau endsAt; một note/session/student; replace nội dung; không public cho Student khác.

ERD/SA v1.2: Chỉ DB now() > ends_at; unique(session_id,student_id); teacher owner và recipient hợp lệ.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `sessionId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `studentId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `NoteInput`
```json
{
  "content": "Example"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/NoteView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "classSessionId": "10000000-0000-4000-8000-000000000001",
    "studentId": "10000000-0000-4000-8000-000000000002",
    "teacherId": "10000000-0000-4000-8000-000000000001",
    "content": "",
    "updatedAt": "2026-12-08T13:00:00Z"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; FEATURE_DISABLED; `409` SESSION_NOT_ENDED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-17 — `GET /api/v1/class-sessions/{sessionId}/note` — `getSessionNote` (SHOULD)

**Frontend → controller → service:** `ClassUI.getSessionNote()` → `ClassApi.getSessionNote()` → `ClassService.getSessionNote()`.

**Actor:** Student. **Trace:** FR-CLS-07.

Student chính recipient, còn quyền đọc lớp

Không note trả data:null; không nhận studentId từ client.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `sessionId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"anyOf": [{"$ref": "#/components/schemas/NoteView"}, {"type": "null"}]}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": null
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-18 — `POST /api/v1/exams` — `createExam` (MUST)

**Frontend → controller → service:** `ExamEditorUI.createExam()` → `ExamApi.createExam()` → `ExamService.createExam()`.

**Actor:** Teacher. **Trace:** FR-EXM-01, FR-EXM-03.

Teacher

Tạo DRAFT; Reading passages=[]; Writing prompt="", minWords=250; skill bất biến.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `CreateExamInput`
```json
{
  "title": "Reading practice",
  "skill": "READING"
}
```

**201 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherExam"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "examId": "10000000-0000-4000-8000-000000000003",
    "title": "Reading practice",
    "skill": "READING",
    "status": "DRAFT",
    "contentLocked": false,
    "passages": []
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-19 — `GET /api/v1/exams` — `listExams` (MUST)

**Frontend → controller → service:** `ExamEditorUI.listExams()`; `AssignmentUI.loadPublishedExamOptions()` (Teacher) → `ExamApi.listExams()` → `ExamService.listExams()`.

**Actor:** Teacher. **Trace:** FR-EXM-04.

Teacher owner

Lọc status tùy chọn; AssignmentUI dùng PUBLISHED; không gửi đáp án trong list.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `status` | query | False | `{"type": "string", "enum": ["DRAFT", "PUBLISHED"]}`  |
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/ExamSummary"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-20 — `GET /api/v1/exams/{examId}` — `getExam` (MUST)

**Frontend → controller → service:** `ExamEditorUI.getExam()` → `ExamApi.getExam()` → `ExamService.getExam()`.

**Actor:** Teacher. **Trace:** FR-EXM-01, FR-EXM-02, FR-EXM-03.

Teacher owner

Trả tree theo thứ tự cùng answer keys; không dùng cho phòng thi Student.

ERD/SA v1.2: Teacher-only đọc question_keys; exam tree ánh xạ exam_sections/question_groups/questions. Student DTO tách riêng.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `examId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherExam"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "examId": "10000000-0000-4000-8000-000000000003",
    "title": "Reading practice",
    "skill": "READING",
    "status": "DRAFT",
    "contentLocked": false,
    "passages": [
      {
        "id": "10000000-0000-4000-8000-000000000001",
        "title": "Sample passage",
        "content": "The library opens on Monday.",
        "groups": [
          {
            "id": "10000000-0000-4000-8000-000000000002",
            "instructions": "Choose the correct answer.",
            "questions": [
              {
                "id": "10000000-0000-4000-8000-000000000003",
                "type": "MULTIPLE_CHOICE",
                "content": "When does the library open?",
                "options": [
                  {
                    "id": "10000000-0000-4000-8000-000000000001",
                    "text": "Monday"
                  },
                  {
                    "id": "10000000-0000-4000-8000-000000000004",
                    "text": "Tuesday"
                  }
                ],
                "correctOptionId": "10000000-0000-4000-8000-000000000001",
                "number": 1
              }
            ]
          }
        ]
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-21 — `PUT /api/v1/exams/{examId}/draft` — `saveDraft` (MUST)

**Frontend → controller → service:** `ExamEditorUI.saveDraft()` → `ExamApi.saveDraft()` → `ExamService.saveDraft()`.

**Actor:** Teacher. **Trace:** FR-EXM-01, FR-EXM-02, FR-EXM-03, FR-EXM-04, FR-EXM-05, FR-EXM-06.

Teacher owner

Whole-tree replace theo skill; ID UUID ổn định do client sinh cho node mới, chỉ thuộc exam; thứ tự mảng quyết định position/number; incomplete draft hợp lệ; published chưa giao sửa content -> DRAFT; locked từ chối đổi content; Matching optional.

ERD/SA v1.2: JSONB per type; questions.exam_id khớp cây cha; renumber và position transaction; lưu key riêng, essay không có key.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `examId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `SaveExamDraftInput`
```json
{
  "passages": [
    {
      "id": "10000000-0000-4000-8000-000000000001",
      "title": "Sample passage",
      "content": "The library opens on Monday.",
      "groups": [
        {
          "id": "10000000-0000-4000-8000-000000000002",
          "instructions": "Choose the correct answer.",
          "questions": [
            {
              "id": "10000000-0000-4000-8000-000000000003",
              "type": "MULTIPLE_CHOICE",
              "content": "When does the library open?",
              "options": [
                {
                  "id": "10000000-0000-4000-8000-000000000001",
                  "text": "Monday"
                },
                {
                  "id": "10000000-0000-4000-8000-000000000004",
                  "text": "Tuesday"
                }
              ],
              "correctOptionId": "10000000-0000-4000-8000-000000000001"
            }
          ]
        }
      ]
    }
  ]
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherExam"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "examId": "10000000-0000-4000-8000-000000000003",
    "title": "Reading practice",
    "skill": "READING",
    "status": "DRAFT",
    "contentLocked": false,
    "passages": [
      {
        "id": "10000000-0000-4000-8000-000000000001",
        "title": "Sample passage",
        "content": "The library opens on Monday.",
        "groups": [
          {
            "id": "10000000-0000-4000-8000-000000000002",
            "instructions": "Choose the correct answer.",
            "questions": [
              {
                "id": "10000000-0000-4000-8000-000000000003",
                "type": "MULTIPLE_CHOICE",
                "content": "When does the library open?",
                "options": [
                  {
                    "id": "10000000-0000-4000-8000-000000000001",
                    "text": "Monday"
                  },
                  {
                    "id": "10000000-0000-4000-8000-000000000004",
                    "text": "Tuesday"
                  }
                ],
                "correctOptionId": "10000000-0000-4000-8000-000000000001",
                "number": 1
              }
            ]
          }
        ]
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` EXAM_LOCKED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; INVALID_DRAFT; QUESTION_TYPE_DISABLED; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-22 — `POST /api/v1/exams/{examId}/publish` — `publishExam` (MUST)

**Frontend → controller → service:** `ExamEditorUI.publishExam()` → `ExamApi.publishExam()` → `ExamService.publishExam()`.

**Actor:** Teacher. **Trace:** FR-EXM-04, FR-EXM-06.

Teacher owner

Validate toàn bộ: Reading 1–3 passage, ≥1 câu, nhóm/instructions, nội dung, đúng key từng type; Writing prompt không rỗng/minWords>0. Trả details theo đường dẫn câu lỗi; không publish khi thiếu. Lặp published hợp lệ trả 200.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `examId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherExam"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "examId": "10000000-0000-4000-8000-000000000003",
    "title": "Reading practice",
    "skill": "READING",
    "status": "PUBLISHED",
    "contentLocked": false,
    "passages": [
      {
        "id": "10000000-0000-4000-8000-000000000001",
        "title": "Sample passage",
        "content": "The library opens on Monday.",
        "groups": [
          {
            "id": "10000000-0000-4000-8000-000000000002",
            "instructions": "Choose the correct answer.",
            "questions": [
              {
                "id": "10000000-0000-4000-8000-000000000003",
                "type": "MULTIPLE_CHOICE",
                "content": "When does the library open?",
                "options": [
                  {
                    "id": "10000000-0000-4000-8000-000000000001",
                    "text": "Monday"
                  },
                  {
                    "id": "10000000-0000-4000-8000-000000000004",
                    "text": "Tuesday"
                  }
                ],
                "correctOptionId": "10000000-0000-4000-8000-000000000001",
                "number": 1
              }
            ]
          }
        ]
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `422` VALIDATION_ERROR; EXAM_INVALID; QUESTION_TYPE_DISABLED; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-23 — `PATCH /api/v1/exams/{examId}/title` — `updateTitle` (MUST)

**Frontend → controller → service:** `ExamEditorUI.updateTitle()` → `ExamApi.updateTitle()` → `ExamService.updateTitle()`.

**Actor:** Teacher. **Trace:** FR-EXM-04.

Teacher owner

Chỉ metadata title, được phép khi locked, không đổi status hay content.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `examId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `TitleInput`
```json
{
  "title": "Reading practice"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherExam"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "examId": "10000000-0000-4000-8000-000000000003",
    "title": "Updated title",
    "skill": "READING",
    "status": "DRAFT",
    "contentLocked": false,
    "passages": [
      {
        "id": "10000000-0000-4000-8000-000000000001",
        "title": "Sample passage",
        "content": "The library opens on Monday.",
        "groups": [
          {
            "id": "10000000-0000-4000-8000-000000000002",
            "instructions": "Choose the correct answer.",
            "questions": [
              {
                "id": "10000000-0000-4000-8000-000000000003",
                "type": "MULTIPLE_CHOICE",
                "content": "When does the library open?",
                "options": [
                  {
                    "id": "10000000-0000-4000-8000-000000000001",
                    "text": "Monday"
                  },
                  {
                    "id": "10000000-0000-4000-8000-000000000004",
                    "text": "Tuesday"
                  }
                ],
                "correctOptionId": "10000000-0000-4000-8000-000000000001",
                "number": 1
              }
            ]
          }
        ]
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-24 — `POST /api/v1/assignments` — `createAssignment` (MUST)

**Frontend → controller → service:** `AssignmentUI.createAssignment()` → `AssignmentApi.createAssignment()` → `AssignmentService.createAssignment()`.

**Actor:** Teacher. **Trace:** FR-ASG-01.

Teacher owner cả Class và Exam

Class active, Exam PUBLISHED; deadline>opensAt; durationMinutes>0; khóa content cùng transaction; Reading cần config hợp lệ.

ERD/SA v1.2: Reading cần band_scales đúng total_questions, org hoặc config global; không quy đổi tuyến tính về 40. Lock exams.locked_at cùng transaction.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `AssignmentInput`
```json
{
  "classId": "10000000-0000-4000-8000-000000000001",
  "examId": "10000000-0000-4000-8000-000000000003",
  "opensAt": "2026-12-08T13:00:00Z",
  "deadline": "2026-12-08T15:00:00Z",
  "durationMinutes": 60
}
```

**201 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherAssignment"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "classId": "10000000-0000-4000-8000-000000000001",
    "examId": "10000000-0000-4000-8000-000000000003",
    "opensAt": "2026-12-08T13:00:00Z",
    "deadline": "2026-12-08T15:00:00Z",
    "durationMinutes": 1,
    "createdAt": "2026-12-08T13:00:00Z",
    "title": "Reading practice",
    "skill": "READING"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; CLASS_ARCHIVED; EXAM_NOT_PUBLISHED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; INVALID_ASSIGNMENT_WINDOW; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE; READING_CONFIG_UNAVAILABLE.

### API-25 — `GET /api/v1/assignments` — `listAssignments` (MUST)

**Frontend → controller → service:** `AssignmentUI.listAssignments()` → `AssignmentApi.listAssignments()` → `AssignmentService.listAssignments()`.

**Actor:** Teacher / Student. **Trace:** FR-ASG-03, FR-ASG-04.

Teacher owner hoặc Student scope membership/history

Lọc classId nếu có; status Student derived, không lộ roster/draft; archive chỉ lịch sử nộp của Student còn quyền.

ERD/SA v1.2: Student status là projection theo SA §7.5; canStartOrResume chỉ đúng khi first start hợp lệ hoặc Attempt in_progress trước endsAt.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | query | False | `{"type": "string", "format": "uuid"}`  |
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/AssignmentView"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [
    {
      "id": "10000000-0000-4000-8000-000000000004",
      "classId": "10000000-0000-4000-8000-000000000001",
      "examId": "10000000-0000-4000-8000-000000000003",
      "opensAt": "2026-12-08T13:00:00Z",
      "deadline": "2026-12-08T15:00:00Z",
      "durationMinutes": 60,
      "createdAt": "2026-12-07T09:00:00Z",
      "title": "Reading practice",
      "skill": "READING",
      "status": "OPEN",
      "attemptId": null,
      "canStartOrResume": true,
      "serverNow": "2026-12-08T13:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 1
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-26 — `GET /api/v1/assignments/{assignmentId}` — `getAssignment` (MUST)

**Frontend → controller → service:** `AssignmentUI.getAssignment()` → `AssignmentApi.getAssignment()` → `AssignmentService.getAssignment()`.

**Actor:** Teacher / Student. **Trace:** FR-ASG-02, FR-ASG-03.

Teacher owner hoặc Student member còn quyền lịch sử. Derived state; canStartOrResume chỉ true nếu lần đầu hợp lệ hoặc existing in_progress và DB now < endsAt; OPEN trong grace không cho edit. Không trả exam/key.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `assignmentId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AssignmentView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000004",
    "classId": "10000000-0000-4000-8000-000000000001",
    "examId": "10000000-0000-4000-8000-000000000003",
    "opensAt": "2026-12-08T13:00:00Z",
    "deadline": "2026-12-08T15:00:00Z",
    "durationMinutes": 60,
    "createdAt": "2026-12-07T09:00:00Z",
    "title": "Reading practice",
    "skill": "READING",
    "status": "OPEN",
    "attemptId": null,
    "canStartOrResume": true,
    "serverNow": "2026-12-08T13:00:00Z"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-27 — `GET /api/v1/assignments/{assignmentId}/submissions` — `listSubmissions` (MUST)

**Frontend → controller → service:** `AssignmentUI.listSubmissions()` → `AssignmentApi.listSubmissions()` → `AssignmentService.listSubmissions()`.

**Actor:** Teacher. **Trace:** FR-ASG-04.

Teacher owner class

Roster đủ điều kiện + lịch sử người đã nộp; active attempt là NOT_SUBMITTED; Teacher có thể thấy Writing draft band nếu đủ 4 điểm; không làm lộ cho Student.

ERD/SA v1.2: Teacher-only draft band lấy grades.overall_band nếu đủ rubric; attempts.band chỉ là projection điểm đã công bố.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `assignmentId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/SubmissionRow"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-28 — `POST /api/v1/assignments/{assignmentId}/attempts` — `startOrResume` (MUST)

**Frontend → controller → service:** `ExamRoomUI.startOrResume()` → `AttemptApi.startOrResume()` → `AttemptService.startOrResume()`.

**Actor:** Student. **Trace:** FR-TAKE-01, FR-TAKE-04, FR-TAKE-07, FR-ASG-02, NFR-REL-03, NFR-TIME-01, NFR-TIME-02, NFR-SEC-01.

Student active enrollment, active class/assignment. First start unique assignment/student, DB now trong [opensAt,deadline], 201; existing in_progress trước endsAt: 200 same ID/startedAt/endsAt, safe exam + canonical answers. Retry cùng key không tạo lần mới, recheck auth/state và trả snapshot hiện tại; không replay thời gian cũ. Đúng deadline first start 0s, anchorToken=null, không edit; expired/closed 409. FR-TAKE-07/NFR-REL-03. Chỉ khi tạo Attempt mới (không áp dụng cho resume): nếu phiên hiện tại có auth_sessions.expires_at < DB now + durationMinutes + 30s thì trả 401 REAUTH_REQUIRED và không tạo Attempt (NFR-SEC-01, BR-AUTH-05, FRD §2.3); UI yêu cầu đăng nhập lại đúng tài khoản rồi gọi lại API-28.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `assignmentId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `StartInput`
```json
{
  "operationKey": "example-operation-001"
}
```

**200 — Resume existing active Attempt**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AttemptSessionDto"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "startedAt": "2026-12-08T13:00:00Z",
    "endsAt": "2026-12-08T14:00:00Z",
    "serverNow": "2026-12-08T13:20:00Z",
    "closeAt": "2026-12-08T14:00:30Z",
    "anchorToken": "example-signed-anchor-token-not-valid-for-real-requests",
    "resumed": true,
    "candidateName": "Nguyen Van A",
    "exam": {
      "examId": "10000000-0000-4000-8000-000000000003",
      "title": "Reading practice",
      "skill": "READING",
      "passages": [
        {
          "id": "10000000-0000-4000-8000-000000000001",
          "title": "Sample passage",
          "content": "The library opens on Monday.",
          "groups": [
            {
              "id": "10000000-0000-4000-8000-000000000002",
              "instructions": "Choose the correct answer.",
              "questions": [
                {
                  "id": "10000000-0000-4000-8000-000000000003",
                  "type": "MULTIPLE_CHOICE",
                  "content": "When does the library open?",
                  "options": [
                    {
                      "id": "10000000-0000-4000-8000-000000000001",
                      "text": "Monday"
                    },
                    {
                      "id": "10000000-0000-4000-8000-000000000004",
                      "text": "Tuesday"
                    }
                  ],
                  "number": 1
                }
              ]
            }
          ]
        }
      ]
    },
    "answers": [
      {
        "questionId": "10000000-0000-4000-8000-000000000003",
        "value": "10000000-0000-4000-8000-000000000001",
        "markedForReview": false,
        "clientTs": "2026-12-08T13:00:01.500Z",
        "clientSeq": 1,
        "serverUpdatedAt": "2026-12-08T13:00:02Z"
      }
    ]
  }
}
```
Headers: `Cache-Control`

**201 — First start; new Attempt**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AttemptSessionDto"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "startedAt": "2026-12-08T13:00:00Z",
    "endsAt": "2026-12-08T14:00:00Z",
    "serverNow": "2026-12-08T13:00:00Z",
    "closeAt": "2026-12-08T14:00:30Z",
    "anchorToken": "example-signed-anchor-token-not-valid-for-real-requests",
    "resumed": false,
    "candidateName": "Nguyen Van A",
    "exam": {
      "examId": "10000000-0000-4000-8000-000000000003",
      "title": "Reading practice",
      "skill": "READING",
      "passages": [
        {
          "id": "10000000-0000-4000-8000-000000000001",
          "title": "Sample passage",
          "content": "The library opens on Monday.",
          "groups": [
            {
              "id": "10000000-0000-4000-8000-000000000002",
              "instructions": "Choose the correct answer.",
              "questions": [
                {
                  "id": "10000000-0000-4000-8000-000000000003",
                  "type": "MULTIPLE_CHOICE",
                  "content": "When does the library open?",
                  "options": [
                    {
                      "id": "10000000-0000-4000-8000-000000000001",
                      "text": "Monday"
                    },
                    {
                      "id": "10000000-0000-4000-8000-000000000004",
                      "text": "Tuesday"
                    }
                  ],
                  "number": 1
                }
              ]
            }
          ]
        }
      ]
    },
    "answers": []
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; REAUTH_REQUIRED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` ASSIGNMENT_NOT_OPEN; ATTEMPT_CLOSED; ATTEMPT_EXPIRED; IDEMPOTENCY_CONFLICT; CLASS_ARCHIVED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-29 — `POST /api/v1/attempts/{attemptId}/sync` — `syncAnswers` (MUST)

**Frontend → controller → service:** `AttemptSyncClient.syncAnswers()` → `AttemptApi.syncAnswers()` → `AttemptService.syncAnswers()`.

**Actor:** Student. **Trace:** FR-TAKE-06, FR-TAKE-10, FR-TAKE-07, NFR-REL-03, NFR-TIME-01, NFR-TIME-02, NFR-REL-01, NFR-REL-02.

Student owner, active membership. Best-effort flush/reconnect; full row per question, signed anchor + elapsedMs → server derives clientTs; per-client clientSeq, strict LWW per question, no cross-device seq comparison. DB admission ≤ closeAt, clientTs < endsAt; ACK per change after commit; stale/duplicate/conflict return canonical; invalid changes rejected individually. See protocol §7.2.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `SyncInput`
```json
{
  "operationKey": "sync-001",
  "changes": [
    {
      "clientId": "10000000-0000-4000-8000-000000000009",
      "clientSeq": 1,
      "anchorToken": "example-signed-anchor-token-not-valid-for-real-requests",
      "elapsedMs": 1500,
      "questionId": "10000000-0000-4000-8000-000000000003",
      "value": "10000000-0000-4000-8000-000000000001",
      "markedForReview": false
    }
  ]
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/SyncAck"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "startedAt": "2026-12-08T13:00:00Z",
    "endsAt": "2026-12-08T14:00:00Z",
    "serverNow": "2026-12-08T13:00:02Z",
    "closeAt": "2026-12-08T14:00:30Z",
    "anchorToken": "example-signed-anchor-token-not-valid-for-real-requests",
    "outcomes": [
      {
        "clientId": "10000000-0000-4000-8000-000000000009",
        "clientSeq": 1,
        "questionId": "10000000-0000-4000-8000-000000000003",
        "status": "APPLIED",
        "code": null,
        "canonical": {
          "questionId": "10000000-0000-4000-8000-000000000003",
          "value": "10000000-0000-4000-8000-000000000001",
          "markedForReview": false,
          "clientTs": "2026-12-08T13:00:01.500Z",
          "clientSeq": 1,
          "serverUpdatedAt": "2026-12-08T13:00:02Z"
        }
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` ATTEMPT_CLOSED; GRACE_EXPIRED; IDEMPOTENCY_CONFLICT; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-30 — `POST /api/v1/attempts/{attemptId}/submit` — `submitAttempt` (MUST)

**Frontend → controller → service:** `ExamRoomUI.submitAttempt()` → `AttemptApi.submitAttempt()` → `AttemptService.submitAttempt()`.

**Actor:** Student. **Trace:** FR-TAKE-08, FR-TAKE-09, FR-GRD-01, FR-TAKE-07, NFR-REL-03, NFR-TIME-01, NFR-TIME-02, NFR-REL-01, NFR-REL-02.

Student owner, valid access. Final pending full rows merged by same LWW, strict cutoff/grace admission, lock attempt; finalize once; Reading score atomic, Writing pending. MANUAL/AUTO intent; server assigns submitSource. Retry same key returns committed outcome only if still authorized; other key closed 409; GET status for recovery. Server worker has no HTTP endpoint.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `SubmitInput`
```json
{
  "operationKey": "submit-001",
  "changes": [],
  "submissionType": "MANUAL"
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/SubmitResult"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "submittedAt": "2026-12-08T13:50:00Z",
    "submissionType": "MANUAL",
    "submitSource": "MANUAL",
    "result": {
      "attemptId": "10000000-0000-4000-8000-000000000001",
      "skill": "WRITING",
      "status": "SUBMITTED"
    },
    "outcomes": []
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` ATTEMPT_CLOSED; GRACE_EXPIRED; IDEMPOTENCY_CONFLICT; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-31 — `GET /api/v1/attempts/{attemptId}/status` — `getAttemptStatus` (MUST)

**Frontend → controller → service:** `ExamRoomUI.getAttemptStatus()` → `AttemptApi.getAttemptStatus()` → `AttemptService.getAttemptStatus()`.

**Actor:** Student. **Trace:** FR-TAKE-04, FR-TAKE-09, FR-TAKE-07, NFR-REL-03, NFR-TIME-01, NFR-TIME-02.

Student owner with authorized access. Read only; fresh serverNow, original startedAt/endsAt, closeAt, canEdit, safe canonical answers while in_progress, new signed anchor only when edit allowed; closed returns result, no answer snapshot; pending Writing never reveals draft. Reconnect or reauth uses this status + API-28/29 as appropriate.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AttemptStatusView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "startedAt": "2026-12-08T13:00:00Z",
    "endsAt": "2026-12-08T14:00:00Z",
    "serverNow": "2026-12-08T13:00:02Z",
    "closeAt": "2026-12-08T14:00:30Z",
    "anchorToken": "example-signed-anchor-token-not-valid-for-real-requests",
    "status": "IN_PROGRESS",
    "resultStatus": "PENDING",
    "submittedAt": null,
    "submissionType": null,
    "submitSource": null,
    "canEdit": true,
    "answers": [
      {
        "questionId": "10000000-0000-4000-8000-000000000003",
        "value": "10000000-0000-4000-8000-000000000001",
        "markedForReview": false,
        "clientTs": "2026-12-08T13:00:01.500Z",
        "clientSeq": 1,
        "serverUpdatedAt": "2026-12-08T13:00:02Z"
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-32 — `GET /api/v1/attempts/{attemptId}/writing-work` — `getWritingWork` (MUST)

**Frontend → controller → service:** `GradingUI.getWritingWork()` → `GradingApi.getWritingWork()` → `GradingService.getWritingWork()`.

**Actor:** Teacher. **Trace:** FR-GRD-02, FR-GRD-03.

Teacher owner class; submitted Writing

Bản nộp frozen, word count, rubric draft/published; không trả AI job ở đây.

ERD/SA v1.2: Đọc essay từ attempt_answers đã frozen; word_count server tính khi nộp; rubric từ grades/grade_items.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/TeacherWritingDto"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "essay": "Example essay text.",
    "wordCount": 3,
    "gradeStatus": null,
    "criteria": [],
    "overallBand": null
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `409` ATTEMPT_NOT_SUBMITTED; `422` VALIDATION_ERROR; WRONG_EXAM_SKILL; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-33 — `PUT /api/v1/attempts/{attemptId}/writing-grade/draft` — `saveWritingDraft` (MUST)

**Frontend → controller → service:** `GradingUI.saveWritingDraft()` → `GradingApi.saveWritingDraft()` → `GradingService.saveWritingDraft()`.

**Actor:** Teacher. **Trace:** FR-GRD-03, FR-GRD-04, FR-GRD-05.

Teacher owner, submitted Writing. Replace full draft 0–4 tiêu chí unique; null/absent score cho phép; overall null nếu thiếu. grades.status=draft; attempts.result_status=pending dù đủ bốn điểm. Không sửa grade published.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `WritingDraftInput`
```json
{
  "scores": [
    {
      "criterion": "TR",
      "score": 7,
      "comment": "Example feedback"
    },
    {
      "criterion": "CC",
      "score": 7,
      "comment": "Example feedback"
    }
  ]
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/WritingGradeView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000002",
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "graderId": "10000000-0000-4000-8000-000000000003",
    "status": "DRAFT",
    "criteria": [
      {
        "criterion": "TR",
        "score": 7,
        "comment": "Example feedback"
      },
      {
        "criterion": "CC",
        "score": 7,
        "comment": "Example feedback"
      }
    ],
    "overallBand": null,
    "updatedAt": "2026-12-08T14:00:00Z",
    "publishedAt": null
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` ATTEMPT_NOT_SUBMITTED; GRADE_ALREADY_PUBLISHED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; WRONG_EXAM_SKILL; INVALID_RUBRIC; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-34 — `POST /api/v1/attempts/{attemptId}/writing-grade/publish` — `publishWritingGrade` (MUST)

**Frontend → controller → service:** `GradingUI.publishWritingGrade()` → `GradingApi.publishWritingGrade()` → `GradingService.publishWritingGrade()`.

**Actor:** Teacher. **Trace:** FR-GRD-03, FR-GRD-04, FR-GRD-05.

Teacher owner, submitted Writing; đủ đúng 4 rubric score, server tính overall. Atomic: grades.status=published, published_at, grader_id, attempts.band=overall_band, attempts.result_status=graded, audit và notification dedupe nếu bật. Không sửa sau publish; retry cùng key trả outcome.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Idempotency-Key` | header | True | `{"type": "string", "minLength": 1, "maxLength": 128}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `WritingPublishInput`
```json
{
  "scores": [
    {
      "criterion": "TR",
      "score": 7,
      "comment": "Example feedback"
    },
    {
      "criterion": "CC",
      "score": 7,
      "comment": "Example feedback"
    },
    {
      "criterion": "LR",
      "score": 6.5,
      "comment": "Example feedback"
    },
    {
      "criterion": "GRA",
      "score": 6.5,
      "comment": "Example feedback"
    }
  ]
}
```

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/WritingGradeView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000002",
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "graderId": "10000000-0000-4000-8000-000000000003",
    "status": "PUBLISHED",
    "criteria": [
      {
        "criterion": "TR",
        "score": 7,
        "comment": "Example feedback"
      },
      {
        "criterion": "CC",
        "score": 7,
        "comment": "Example feedback"
      },
      {
        "criterion": "LR",
        "score": 6.5,
        "comment": "Example feedback"
      },
      {
        "criterion": "GRA",
        "score": 6.5,
        "comment": "Example feedback"
      }
    ],
    "overallBand": 7,
    "updatedAt": "2026-12-08T14:00:00Z",
    "publishedAt": "2026-12-08T14:00:00Z"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; `409` IDEMPOTENCY_CONFLICT; ATTEMPT_NOT_SUBMITTED; GRADE_ALREADY_PUBLISHED; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; WRONG_EXAM_SKILL; INVALID_RUBRIC; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-35 — `GET /api/v1/attempts/{attemptId}/result` — `getStudentResult` (MUST)

**Frontend → controller → service:** `ResultUI.getStudentResult()` → `GradingApi.getStudentResult()` → `GradingService.getStudentResult()`.

**Actor:** Student. **Trace:** FR-GRD-01, FR-GRD-05.

Student owner, authorized history

Reading summary only; Writing draft/pending chỉ SUBMITTED, không grade/comment; published rubric visible; active attempt không có result.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/StudentResultDto"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "skill": "WRITING",
    "status": "SUBMITTED"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `409` ATTEMPT_NOT_SUBMITTED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-36 — `GET /api/v1/attempts/{attemptId}/reading-review` — `getReadingReview` (MUST)

**Frontend → controller → service:** `ResultUI.getReadingReview()` → `GradingApi.getReadingReview()` → `GradingService.getReadingReview()`.

**Actor:** Student. **Trace:** FR-GRD-06.

Student owner, authorized history; submitted & graded Reading (`CR-11`)

Available immediately after Reading attempt is `submitted` and `graded` (no longer gated by `assignment.deadline + 30s` per `CR-11` / `D-18`, `FR-GRD-06`, `NFR-SEC-02`, `BR-GRD-02`); active (`in_progress`) attempts return `409 ATTEMPT_NOT_SUBMITTED`; safe exam không bao giờ có key.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/ReadingReviewDto"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "questions": [
      {
        "questionId": "10000000-0000-4000-8000-000000000003",
        "number": 1,
        "studentAnswer": "10000000-0000-4000-8000-000000000001",
        "correctAnswers": [
          "10000000-0000-4000-8000-000000000001"
        ],
        "correct": true
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `409` ATTEMPT_NOT_SUBMITTED; `REVIEW_NOT_AVAILABLE` *(deprecated cho Reading từ `CR-11`)*; `422` VALIDATION_ERROR; WRONG_EXAM_SKILL; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-37 — `POST /api/v1/attempts/{attemptId}/ai-suggestions` — `requestSuggestion` (SHOULD)

**Frontend → controller → service:** `GradingUI.requestSuggestion()` → `GradingApi.requestSuggestion()` → `AIGradingService.requestSuggestion()`.

**Actor:** Teacher. **Trace:** FR-GRD-07.

Teacher owner, requester, submitted Writing, SHOULD. Reuse successful job same org/target/requester/input_hash/prompt_version; reuse pending/running job cùng input. Trả 202 ≤300ms cho queued/running hoặc 200 cho reuse succeeded; job timeout 90s, manual retry key mới khi failed/timeout. Không auto save/publish rubric. If an active job for the same target has a different input hash/prompt version, return 409 AI_JOB_IN_PROGRESS until terminal; same input is reused.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `attemptId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request** — `AIRequest`
```json
{
  "operationKey": "example-operation-001"
}
```

**200 — Reuse previously successful suggestion (poll API-38 for result)**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AIJobAck"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "jobId": "10000000-0000-4000-8000-000000000001",
    "status": "SUCCEEDED",
    "requestedAt": "2026-12-08T13:00:00Z",
    "expiresAt": "2026-12-08T13:01:30Z"
  }
}
```
Headers: `Cache-Control`

**202 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AIJobAck"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "jobId": "10000000-0000-4000-8000-000000000001",
    "status": "PENDING",
    "requestedAt": "2026-12-08T13:00:00Z",
    "expiresAt": "2026-12-08T13:01:30Z"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; FEATURE_DISABLED; `409` ATTEMPT_NOT_SUBMITTED; AI_JOB_IN_PROGRESS; IDEMPOTENCY_CONFLICT; `413` PAYLOAD_TOO_LARGE; `422` VALIDATION_ERROR; WRONG_EXAM_SKILL; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-38 — `GET /api/v1/ai-suggestions/{jobId}` — `getSuggestionStatus` (SHOULD)

**Frontend → controller → service:** `GradingUI.getSuggestionStatus()` → `GradingApi.getSuggestionStatus()` → `AIGradingService.getSuggestionStatus()`.

**Actor:** Teacher. **Trace:** FR-GRD-07.

Teacher owner class và requester; enabled

Poll 2s đề xuất; failed job trả 200 status FAILED, errorCode; validate score/quote; max 2 invalid retries, total 3 calls.

ERD/SA v1.2: DB queued→PENDING, running→RUNNING, succeeded→SUCCEEDED, failed/timeout→FAILED (AI_TIMEOUT khi timeout).

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `jobId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/AIJobView"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "jobId": "10000000-0000-4000-8000-000000000001",
    "status": "FAILED",
    "requestedAt": "2026-12-08T13:00:00Z",
    "expiresAt": "2026-12-08T13:01:30Z",
    "errorCode": "AI_TIMEOUT"
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-39 — `GET /api/v1/dashboard/student-home` — `getStudentHome` (MUST)

**Frontend → controller → service:** `DashboardUI.getStudentHome()` → `DashboardApi.getStudentHome()` → `DashboardService.getStudentHome()`.

**Actor:** Student. **Trace:** FR-DSH-01.

Student

Bài chưa nộp còn hạn (kể cả chưa mở), sort deadline; lịch upcoming; only active classes.

ERD/SA v1.2: StudentAssignment dùng canStartOrResume; chỉ active membership; không bỏ Attempt đang grace khỏi status vì hết giờ.

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/StudentHome"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "dueAssignments": [
      {
        "id": "10000000-0000-4000-8000-000000000004",
        "classId": "10000000-0000-4000-8000-000000000001",
        "examId": "10000000-0000-4000-8000-000000000003",
        "opensAt": "2026-12-08T13:00:00Z",
        "deadline": "2026-12-08T15:00:00Z",
        "durationMinutes": 60,
        "createdAt": "2026-12-07T09:00:00Z",
        "title": "Reading practice",
        "skill": "READING",
        "status": "OPEN",
        "attemptId": null,
        "canStartOrResume": true,
        "serverNow": "2026-12-08T13:00:00Z"
      }
    ],
    "upcomingSessions": []
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-40 — `GET /api/v1/classes/{classId}/dashboard` — `getClassDashboard` (SHOULD)

**Frontend → controller → service:** `DashboardUI.getClassDashboard()` → `DashboardApi.getClassDashboard()` → `DashboardService.getClassDashboard()`.

**Actor:** Teacher. **Trace:** FR-DSH-02.

Teacher owner, SHOULD enabled. Denominator = distinct active enrollment lúc đọc UNION Student đã nộp Assignment; numerator submitted kể cả auto; rate 0..1, denominator=0 → null; mean chỉ band visible; không có điểm → null. ASM-14 của SA v1.2.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/ClassDashboard"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "classId": "10000000-0000-4000-8000-000000000001",
    "assignments": [
      {
        "assignmentId": "10000000-0000-4000-8000-000000000004",
        "title": "Reading practice",
        "eligibleCount": 0,
        "submittedCount": 0,
        "submissionRate": null,
        "meanBand": null
      }
    ]
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-41 — `GET /api/v1/dashboard/students/{studentId}/progress` — `getStudentProgress` (SHOULD)

**Frontend → controller → service:** `DashboardUI.getStudentProgress()` → `DashboardApi.getStudentProgress()` → `DashboardService.getStudentProgress()`.

**Actor:** Teacher / Student. **Trace:** FR-DSH-03.

Student self hoặc Teacher owner classId bắt buộc; enabled

Teacher chỉ dữ liệu lớp sở hữu; Student own history còn quyền; points sorted submittedAt; chỉ band visible; optional classId cho Student.

ERD/SA v1.2: Teacher chỉ scope class sở hữu; Student chỉ history còn quyền; band Writing chỉ khi published.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `studentId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `classId` | query | False | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"$ref": "#/components/schemas/StudentProgress"}}, "required": ["data"], "additionalProperties": false}`
```json
{
  "data": {
    "studentId": "10000000-0000-4000-8000-000000000002",
    "points": []
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-42 — `GET /api/v1/classes/{classId}/scores.csv` — `exportClassScores` (SHOULD)

**Frontend → controller → service:** `DashboardUI.exportClassScores()` → `DashboardApi.exportClassScores()` → `DashboardService.exportClassScores()`.

**Actor:** Teacher. **Trace:** FR-DSH-04.

Teacher owner; enabled

UTF-8 text/csv; columns assignmentId,studentId,fullName,skill,submittedAt,band; blank nếu chưa có điểm visible; quote CSV và chống spreadsheet formula injection.

ERD/SA v1.2: Denominator/roster theo ASM-14; không xuất draft.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `classId` | path | True | `{"type": "string", "format": "uuid"}`  |

**Request body:** none.

**200 — CSV file**
`text/csv`; schema: `{"type": "string"}`
```text
assignmentId,studentId,fullName,skill,submittedAt,band
10000000-0000-4000-8000-000000000004,10000000-0000-4000-8000-000000000002,Nguyen Van A,WRITING,,

```
Headers: `Content-Disposition`, `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-43 — `GET /api/v1/notifications` — `listNotifications` (SHOULD)

**Frontend → controller → service:** `NotificationUI.listNotifications()` → `NotificationApi.listNotifications()` → `NotificationService.listNotifications()`.

**Actor:** Student. **Trace:** FR-NTF-01, FR-NTF-02.

Student recipient; enabled

Chỉ notification còn quyền với lớp; sort createdAt desc; event in-app + reminder dedup.

ERD/SA v1.2: notifications org_id/user_id, dedupe_key; lọc lớp còn quyền.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `page` | query | False | `{"type": "integer", "minimum": 1, "default": 1}`  |
| `pageSize` | query | False | `{"type": "integer", "minimum": 1, "maximum": 100, "default": 50}`  |

**Request body:** none.

**200 — Success**
`application/json`; schema: `{"type": "object", "properties": {"data": {"type": "array", "items": {"$ref": "#/components/schemas/NotificationView"}}, "pagination": {"type": "object", "properties": {"page": {"type": "integer", "minimum": 1}, "pageSize": {"type": "integer", "minimum": 1}, "total": {"type": "integer", "minimum": 0}}, "required": ["page", "pageSize", "total"], "additionalProperties": false}}, "required": ["data", "pagination"], "additionalProperties": false}`
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 0
  }
}
```
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

### API-44 — `POST /api/v1/notifications/{notificationId}/read` — `markRead` (SHOULD)

**Frontend → controller → service:** `NotificationUI.markRead()` → `NotificationApi.markRead()` → `NotificationService.markRead()`.

**Actor:** Student. **Trace:** FR-NTF-01, FR-NTF-02.

Student recipient; enabled

Idempotent; giữ readAt lần đầu; scope recheck.

ERD/SA v1.2: Set read_at lần đầu, check org/user/object scope.

| Parameter | Location | Required | Schema / description |
|---|---|---|---|
| `notificationId` | path | True | `{"type": "string", "format": "uuid"}`  |
| `Origin` | header | True | `{"type": "string", "format": "uri"}` Browser-managed exact trusted origin; missing/null/mismatch rejected. |

**Request body:** none.

**204 — No content**
Headers: `Cache-Control`

**Errors:** `400` MALFORMED_REQUEST; `401` UNAUTHENTICATED; `403` FORBIDDEN; CSRF_REJECTED; `404` NOT_FOUND; FEATURE_DISABLED; `422` VALIDATION_ERROR; `429` RATE_LIMITED; `500` INTERNAL_ERROR; `503` SERVICE_UNAVAILABLE.

## 6. Schema catalog — exact wire types
Schema ở đây và YAML được sinh cùng dữ liệu. JSON Schema dùng $ref tới components/schemas; additionalProperties=false cho object kín. Điều kiện nghiệp vụ liên trường ở §5/7.

### ErrorDetail
```json
{
  "type": "object",
  "properties": {
    "path": {
      "type": "string"
    },
    "code": {
      "type": "string"
    },
    "message": {
      "type": "string"
    }
  },
  "required": [
    "code",
    "message"
  ],
  "additionalProperties": false
}
```

### ErrorEnvelope
```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "object",
      "properties": {
        "code": {
          "type": "string"
        },
        "message": {
          "type": "string"
        },
        "details": {
          "type": "array",
          "items": {
            "$ref": "#/components/schemas/ErrorDetail"
          }
        }
      },
      "required": [
        "code",
        "message",
        "details"
      ],
      "additionalProperties": false
    }
  },
  "required": [
    "error"
  ],
  "additionalProperties": false
}
```

### UserSummary
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "fullName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "email": {
      "type": "string",
      "format": "email"
    },
    "role": {
      "type": "string",
      "enum": [
        "TEACHER",
        "STUDENT"
      ]
    },
    "organizationId": {
      "type": "string",
      "format": "uuid"
    },
    "timezone": {
      "type": "string",
      "minLength": 1
    }
  },
  "required": [
    "id",
    "fullName",
    "email",
    "role",
    "organizationId",
    "timezone"
  ],
  "additionalProperties": false
}
```

### AuthResult
```json
{
  "type": "object",
  "properties": {
    "user": {
      "$ref": "#/components/schemas/UserSummary"
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "user",
    "expiresAt"
  ],
  "additionalProperties": false
}
```

### RegisterInput
```json
{
  "type": "object",
  "properties": {
    "fullName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "email": {
      "type": "string",
      "format": "email"
    },
    "password": {
      "type": "string",
      "minLength": 8,
      "maxLength": 1024,
      "writeOnly": true
    },
    "role": {
      "type": "string",
      "enum": [
        "TEACHER",
        "STUDENT"
      ]
    }
  },
  "required": [
    "fullName",
    "email",
    "password",
    "role"
  ],
  "additionalProperties": false
}
```

### LoginInput
```json
{
  "type": "object",
  "properties": {
    "email": {
      "type": "string",
      "format": "email"
    },
    "password": {
      "type": "string",
      "minLength": 1,
      "maxLength": 1024,
      "writeOnly": true
    }
  },
  "required": [
    "email",
    "password"
  ],
  "additionalProperties": false
}
```

### ClassInput
```json
{
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "description": {
      "type": "string"
    },
    "targetBand": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    }
  },
  "required": [
    "name",
    "description",
    "targetBand"
  ],
  "additionalProperties": false
}
```

### ClassPatch
```json
{
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "description": {
      "type": "string"
    },
    "targetBand": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    }
  },
  "required": [],
  "additionalProperties": false,
  "minProperties": 1
}
```

### StudentClass
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "teacherId": {
      "type": "string",
      "format": "uuid"
    },
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "description": {
      "type": "string"
    },
    "targetBand": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    },
    "archivedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "teacherId",
    "name",
    "description",
    "targetBand",
    "archivedAt"
  ],
  "additionalProperties": false
}
```

### TeacherClass
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "teacherId": {
      "type": "string",
      "format": "uuid"
    },
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "description": {
      "type": "string"
    },
    "targetBand": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    },
    "archivedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    },
    "joinCode": {
      "type": "string",
      "pattern": "^[A-Za-z0-9]{6}$"
    }
  },
  "required": [
    "id",
    "teacherId",
    "name",
    "description",
    "targetBand",
    "archivedAt",
    "joinCode"
  ],
  "additionalProperties": false
}
```

### ClassView
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/StudentClass"
    },
    {
      "$ref": "#/components/schemas/TeacherClass"
    }
  ]
}
```

### TeacherClassDetail
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "teacherId": {
      "type": "string",
      "format": "uuid"
    },
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "description": {
      "type": "string"
    },
    "targetBand": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    },
    "archivedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    },
    "joinCode": {
      "type": "string",
      "pattern": "^[A-Za-z0-9]{6}$"
    },
    "sessions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/SessionView"
      }
    }
  },
  "required": [
    "id",
    "teacherId",
    "name",
    "description",
    "targetBand",
    "archivedAt",
    "joinCode",
    "sessions"
  ],
  "additionalProperties": false
}
```

### ClassDetailView
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/StudentClass"
    },
    {
      "$ref": "#/components/schemas/TeacherClassDetail"
    }
  ]
}
```

### JoinCodeInput
```json
{
  "type": "object",
  "properties": {
    "code": {
      "type": "string",
      "minLength": 1,
      "maxLength": 32,
      "description": "Trim and uppercase before validation; normalized value must match six alphanumeric characters."
    }
  },
  "required": [
    "code"
  ],
  "additionalProperties": false
}
```

### JoinPreview
```json
{
  "type": "object",
  "properties": {
    "className": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "teacherName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    }
  },
  "required": [
    "className",
    "teacherName"
  ],
  "additionalProperties": false
}
```

### JoinResult
```json
{
  "type": "object",
  "properties": {
    "class": {
      "$ref": "#/components/schemas/StudentClass"
    },
    "enrollmentId": {
      "type": "string",
      "format": "uuid"
    },
    "alreadyJoined": {
      "type": "boolean"
    }
  },
  "required": [
    "class",
    "enrollmentId",
    "alreadyJoined"
  ],
  "additionalProperties": false
}
```

### JoinCodeResult
```json
{
  "type": "object",
  "properties": {
    "joinCode": {
      "type": "string",
      "pattern": "^[A-Za-z0-9]{6}$"
    }
  },
  "required": [
    "joinCode"
  ],
  "additionalProperties": false
}
```

### StudentRosterItem
```json
{
  "type": "object",
  "properties": {
    "studentId": {
      "type": "string",
      "format": "uuid"
    },
    "fullName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "joinedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "studentId",
    "fullName",
    "joinedAt"
  ],
  "additionalProperties": false
}
```

### SessionInput
```json
{
  "type": "object",
  "properties": {
    "startsAt": {
      "type": "string",
      "format": "date-time"
    },
    "endsAt": {
      "type": "string",
      "format": "date-time"
    },
    "meetingUrl": {
      "type": "string",
      "format": "uri",
      "pattern": "^https?://"
    }
  },
  "required": [
    "startsAt",
    "endsAt",
    "meetingUrl"
  ],
  "additionalProperties": false
}
```

### SessionView
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "classId": {
      "type": "string",
      "format": "uuid"
    },
    "className": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "startsAt": {
      "type": "string",
      "format": "date-time"
    },
    "endsAt": {
      "type": "string",
      "format": "date-time"
    },
    "meetingUrl": {
      "type": "string",
      "format": "uri",
      "pattern": "^https?://"
    }
  },
  "required": [
    "id",
    "classId",
    "className",
    "startsAt",
    "endsAt",
    "meetingUrl"
  ],
  "additionalProperties": false
}
```

### NoteInput
```json
{
  "type": "object",
  "properties": {
    "content": {
      "type": "string",
      "minLength": 1
    }
  },
  "required": [
    "content"
  ],
  "additionalProperties": false
}
```

### NoteView
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "classSessionId": {
      "type": "string",
      "format": "uuid"
    },
    "studentId": {
      "type": "string",
      "format": "uuid"
    },
    "teacherId": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "id",
    "classSessionId",
    "studentId",
    "teacherId",
    "content",
    "updatedAt"
  ],
  "additionalProperties": false
}
```

### Option
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "text": {
      "type": "string"
    }
  },
  "required": [
    "id",
    "text"
  ],
  "additionalProperties": false
}
```

### HeadingOptionView
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "text": {
      "type": "string"
    }
  },
  "required": [
    "id",
    "text"
  ],
  "additionalProperties": false
}
```

### MultipleChoiceDraft
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "type": {
      "type": "string",
      "enum": [
        "MULTIPLE_CHOICE"
      ]
    },
    "options": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/components/schemas/Option"
          },
          "maxItems": 6,
          "minItems": 2
        },
        {
          "type": "null"
        }
      ]
    },
    "correctOptionId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "type"
  ],
  "additionalProperties": false
}
```

### MultipleChoiceSafe
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "MULTIPLE_CHOICE"
      ]
    },
    "options": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/Option"
      },
      "maxItems": 6,
      "minItems": 2
    }
  },
  "required": [
    "id",
    "content",
    "number",
    "type",
    "options"
  ],
  "additionalProperties": false
}
```

### MultipleChoiceTeacher
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "MULTIPLE_CHOICE"
      ]
    },
    "options": {
      "anyOf": [
        {
          "type": "array",
          "items": {
            "$ref": "#/components/schemas/Option"
          },
          "maxItems": 6,
          "minItems": 2
        },
        {
          "type": "null"
        }
      ]
    },
    "correctOptionId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "number",
    "type"
  ],
  "additionalProperties": false
}
```

### TruthDraft
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "type": {
      "type": "string",
      "enum": [
        "TRUE_FALSE_NOT_GIVEN"
      ]
    },
    "variant": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "TFNG",
            "YNNG"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "correctValue": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "TRUE",
            "FALSE",
            "YES",
            "NO",
            "NOT_GIVEN"
          ]
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "type"
  ],
  "additionalProperties": false
}
```

### TruthSafe
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "TRUE_FALSE_NOT_GIVEN"
      ]
    },
    "variant": {
      "type": "string",
      "enum": [
        "TFNG",
        "YNNG"
      ]
    }
  },
  "required": [
    "id",
    "content",
    "number",
    "type",
    "variant"
  ],
  "additionalProperties": false
}
```

### TruthTeacher
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "TRUE_FALSE_NOT_GIVEN"
      ]
    },
    "variant": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "TFNG",
            "YNNG"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "correctValue": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "TRUE",
            "FALSE",
            "YES",
            "NO",
            "NOT_GIVEN"
          ]
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "number",
    "type"
  ],
  "additionalProperties": false
}
```

### GapFillDraft
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "type": {
      "type": "string",
      "enum": [
        "GAP_FILL"
      ]
    },
    "wordLimit": {
      "anyOf": [
        {
          "type": "integer",
          "minimum": 1
        },
        {
          "type": "null"
        }
      ]
    },
    "acceptedAnswers": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  },
  "required": [
    "id",
    "type"
  ],
  "additionalProperties": false
}
```

### GapFillSafe
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "GAP_FILL"
      ]
    },
    "wordLimit": {
      "type": "integer",
      "minimum": 1
    }
  },
  "required": [
    "id",
    "content",
    "number",
    "type",
    "wordLimit"
  ],
  "additionalProperties": false
}
```

### GapFillTeacher
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "GAP_FILL"
      ]
    },
    "wordLimit": {
      "anyOf": [
        {
          "type": "integer",
          "minimum": 1
        },
        {
          "type": "null"
        }
      ]
    },
    "acceptedAnswers": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  },
  "required": [
    "id",
    "number",
    "type"
  ],
  "additionalProperties": false
}
```

### MatchingHeadingsDraft
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "type": {
      "type": "string",
      "enum": [
        "MATCHING_HEADINGS"
      ]
    },
    "correctHeadingId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "type"
  ],
  "additionalProperties": false
}
```

### MatchingHeadingsSafe
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "MATCHING_HEADINGS"
      ]
    }
  },
  "required": [
    "id",
    "content",
    "number",
    "type"
  ],
  "additionalProperties": false
}
```

### MatchingHeadingsTeacher
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "content": {
      "type": "string"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "type": {
      "type": "string",
      "enum": [
        "MATCHING_HEADINGS"
      ]
    },
    "correctHeadingId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "number",
    "type"
  ],
  "additionalProperties": false
}
```

### DraftQuestion
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/MultipleChoiceDraft"
    },
    {
      "$ref": "#/components/schemas/TruthDraft"
    },
    {
      "$ref": "#/components/schemas/GapFillDraft"
    },
    {
      "$ref": "#/components/schemas/MatchingHeadingsDraft"
    }
  ]
}
```

### SafeQuestion
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/MultipleChoiceSafe"
    },
    {
      "$ref": "#/components/schemas/TruthSafe"
    },
    {
      "$ref": "#/components/schemas/GapFillSafe"
    },
    {
      "$ref": "#/components/schemas/MatchingHeadingsSafe"
    }
  ]
}
```

### TeacherQuestion
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/MultipleChoiceTeacher"
    },
    {
      "$ref": "#/components/schemas/TruthTeacher"
    },
    {
      "$ref": "#/components/schemas/GapFillTeacher"
    },
    {
      "$ref": "#/components/schemas/MatchingHeadingsTeacher"
    }
  ]
}
```

### DraftGroup
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "instructions": {
      "type": "string"
    },
    "questions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/DraftQuestion"
      }
    },
    "headingOptions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/HeadingOptionView"
      }
    },
    "sharedContent": {
      "type": "string",
      "description": "Optional shared passage fragment/template using {{q:<questionId>}}; no answer keys."
    }
  },
  "required": [
    "id",
    "questions"
  ],
  "additionalProperties": false
}
```

### DraftPassage
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string"
    },
    "content": {
      "type": "string"
    },
    "groups": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/DraftGroup"
      }
    }
  },
  "required": [
    "id",
    "groups"
  ],
  "additionalProperties": false
}
```

### SafeGroup
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "instructions": {
      "type": "string"
    },
    "questions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/SafeQuestion"
      },
      "minItems": 1
    },
    "headingOptions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/HeadingOptionView"
      }
    },
    "sharedContent": {
      "type": "string",
      "description": "Optional shared passage fragment/template using {{q:<questionId>}}; no answer keys."
    }
  },
  "required": [
    "id",
    "instructions",
    "questions"
  ],
  "additionalProperties": false
}
```

### SafePassage
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string"
    },
    "content": {
      "type": "string"
    },
    "groups": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/SafeGroup"
      },
      "minItems": 1
    }
  },
  "required": [
    "id",
    "title",
    "content",
    "groups"
  ],
  "additionalProperties": false
}
```

### TeacherGroup
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "instructions": {
      "type": "string"
    },
    "questions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/TeacherQuestion"
      }
    },
    "headingOptions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/HeadingOptionView"
      }
    },
    "sharedContent": {
      "type": "string",
      "description": "Optional shared passage fragment/template using {{q:<questionId>}}; no answer keys."
    }
  },
  "required": [
    "id",
    "instructions",
    "questions"
  ],
  "additionalProperties": false
}
```

### TeacherPassage
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string"
    },
    "content": {
      "type": "string"
    },
    "groups": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/TeacherGroup"
      }
    }
  },
  "required": [
    "id",
    "title",
    "content",
    "groups"
  ],
  "additionalProperties": false
}
```

### CreateExamInput
```json
{
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING",
        "WRITING"
      ]
    }
  },
  "required": [
    "title",
    "skill"
  ],
  "additionalProperties": false
}
```

### DraftReading
```json
{
  "type": "object",
  "properties": {
    "passages": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/DraftPassage"
      },
      "maxItems": 3
    }
  },
  "required": [
    "passages"
  ],
  "additionalProperties": false
}
```

### DraftWriting
```json
{
  "type": "object",
  "properties": {
    "prompt": {
      "type": "string"
    },
    "minWords": {
      "type": "integer",
      "minimum": 1
    }
  },
  "required": [
    "prompt"
  ],
  "additionalProperties": false
}
```

### SaveExamDraftInput
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/DraftReading"
    },
    {
      "$ref": "#/components/schemas/DraftWriting"
    }
  ]
}
```

### TitleInput
```json
{
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    }
  },
  "required": [
    "title"
  ],
  "additionalProperties": false
}
```

### ExamSummary
```json
{
  "type": "object",
  "properties": {
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING",
        "WRITING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "DRAFT",
        "PUBLISHED"
      ]
    },
    "contentLocked": {
      "type": "boolean"
    }
  },
  "required": [
    "examId",
    "title",
    "skill",
    "status",
    "contentLocked"
  ],
  "additionalProperties": false
}
```

### TeacherReadingExam
```json
{
  "type": "object",
  "properties": {
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "DRAFT",
        "PUBLISHED"
      ]
    },
    "contentLocked": {
      "type": "boolean"
    },
    "passages": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/TeacherPassage"
      },
      "maxItems": 3
    }
  },
  "required": [
    "examId",
    "title",
    "skill",
    "status",
    "contentLocked",
    "passages"
  ],
  "additionalProperties": false
}
```

### TeacherWritingExam
```json
{
  "type": "object",
  "properties": {
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "WRITING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "DRAFT",
        "PUBLISHED"
      ]
    },
    "contentLocked": {
      "type": "boolean"
    },
    "prompt": {
      "type": "string"
    },
    "minWords": {
      "type": "integer",
      "minimum": 1
    }
  },
  "required": [
    "examId",
    "title",
    "skill",
    "status",
    "contentLocked",
    "prompt",
    "minWords"
  ],
  "additionalProperties": false
}
```

### TeacherExam
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/TeacherReadingExam"
    },
    {
      "$ref": "#/components/schemas/TeacherWritingExam"
    }
  ]
}
```

### SafeReadingExam
```json
{
  "type": "object",
  "properties": {
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING"
      ]
    },
    "passages": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/SafePassage"
      },
      "minItems": 1,
      "maxItems": 3
    }
  },
  "required": [
    "examId",
    "title",
    "skill",
    "passages"
  ],
  "additionalProperties": false
}
```

### SafeWritingExam
```json
{
  "type": "object",
  "properties": {
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "WRITING"
      ]
    },
    "prompt": {
      "type": "string",
      "minLength": 1
    },
    "minWords": {
      "type": "integer",
      "minimum": 1
    },
    "essayQuestionId": {
      "type": "string",
      "format": "uuid"
    }
  },
  "required": [
    "examId",
    "title",
    "skill",
    "prompt",
    "minWords",
    "essayQuestionId"
  ],
  "additionalProperties": false
}
```

### SafeExamDto
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/SafeReadingExam"
    },
    {
      "$ref": "#/components/schemas/SafeWritingExam"
    }
  ]
}
```

### AssignmentInput
```json
{
  "type": "object",
  "properties": {
    "classId": {
      "type": "string",
      "format": "uuid"
    },
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "opensAt": {
      "type": "string",
      "format": "date-time"
    },
    "deadline": {
      "type": "string",
      "format": "date-time"
    },
    "durationMinutes": {
      "type": "integer",
      "minimum": 1
    }
  },
  "required": [
    "classId",
    "examId",
    "opensAt",
    "deadline",
    "durationMinutes"
  ],
  "additionalProperties": false
}
```

### TeacherAssignment
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "classId": {
      "type": "string",
      "format": "uuid"
    },
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "opensAt": {
      "type": "string",
      "format": "date-time"
    },
    "deadline": {
      "type": "string",
      "format": "date-time"
    },
    "durationMinutes": {
      "type": "integer",
      "minimum": 1
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING",
        "WRITING"
      ]
    }
  },
  "required": [
    "id",
    "classId",
    "examId",
    "opensAt",
    "deadline",
    "durationMinutes",
    "createdAt",
    "title",
    "skill"
  ],
  "additionalProperties": false
}
```

### StudentAssignment
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "classId": {
      "type": "string",
      "format": "uuid"
    },
    "examId": {
      "type": "string",
      "format": "uuid"
    },
    "opensAt": {
      "type": "string",
      "format": "date-time"
    },
    "deadline": {
      "type": "string",
      "format": "date-time"
    },
    "durationMinutes": {
      "type": "integer",
      "minimum": 1
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING",
        "WRITING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "NOT_OPEN",
        "OPEN",
        "SUBMITTED",
        "GRADED",
        "OVERDUE"
      ]
    },
    "attemptId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    },
    "canStartOrResume": {
      "type": "boolean"
    },
    "serverNow": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "id",
    "classId",
    "examId",
    "opensAt",
    "deadline",
    "durationMinutes",
    "createdAt",
    "title",
    "skill",
    "status",
    "attemptId",
    "canStartOrResume",
    "serverNow"
  ],
  "additionalProperties": false
}
```

### AssignmentView
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/TeacherAssignment"
    },
    {
      "$ref": "#/components/schemas/StudentAssignment"
    }
  ]
}
```

### SubmissionRow
```json
{
  "type": "object",
  "properties": {
    "studentId": {
      "type": "string",
      "format": "uuid"
    },
    "fullName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "attemptId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "NOT_SUBMITTED",
        "SUBMITTED"
      ]
    },
    "submittedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    },
    "band": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 9,
          "multipleOf": 0.5
        },
        {
          "type": "null"
        }
      ]
    },
    "gradeStatus": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "DRAFT",
            "PUBLISHED"
          ]
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "studentId",
    "fullName",
    "attemptId",
    "status",
    "submittedAt",
    "band",
    "gradeStatus"
  ],
  "additionalProperties": false
}
```

### StartInput
```json
{
  "type": "object",
  "properties": {
    "operationKey": {
      "type": "string",
      "minLength": 1,
      "maxLength": 128
    }
  },
  "required": [
    "operationKey"
  ],
  "additionalProperties": false
}
```

### AttemptSessionDto
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "endsAt": {
      "type": "string",
      "format": "date-time"
    },
    "serverNow": {
      "type": "string",
      "format": "date-time"
    },
    "closeAt": {
      "type": "string",
      "format": "date-time"
    },
    "anchorToken": {
      "anyOf": [
        {
          "type": "string",
          "minLength": 1,
          "maxLength": 2048
        },
        {
          "type": "null"
        }
      ]
    },
    "resumed": {
      "type": "boolean"
    },
    "candidateName": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "exam": {
      "$ref": "#/components/schemas/SafeExamDto"
    },
    "answers": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/AnswerSnapshot"
      }
    }
  },
  "required": [
    "attemptId",
    "startedAt",
    "endsAt",
    "serverNow",
    "closeAt",
    "anchorToken",
    "resumed",
    "candidateName",
    "exam",
    "answers"
  ],
  "additionalProperties": false
}
```

### ReadingChange
```json
{
  "type": "object",
  "properties": {
    "clientId": {
      "type": "string",
      "format": "uuid"
    },
    "clientSeq": {
      "type": "integer",
      "minimum": 1
    },
    "anchorToken": {
      "type": "string",
      "minLength": 1,
      "maxLength": 2048
    },
    "elapsedMs": {
      "type": "integer",
      "minimum": 0
    },
    "questionId": {
      "type": "string",
      "format": "uuid"
    },
    "value": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ]
    },
    "markedForReview": {
      "type": "boolean"
    }
  },
  "required": [
    "clientId",
    "clientSeq",
    "anchorToken",
    "elapsedMs",
    "questionId",
    "value",
    "markedForReview"
  ],
  "additionalProperties": false
}
```

### WritingChange
```json
{
  "type": "object",
  "properties": {
    "clientId": {
      "type": "string",
      "format": "uuid"
    },
    "clientSeq": {
      "type": "integer",
      "minimum": 1
    },
    "anchorToken": {
      "type": "string",
      "minLength": 1,
      "maxLength": 2048
    },
    "elapsedMs": {
      "type": "integer",
      "minimum": 0
    },
    "questionId": {
      "type": "string",
      "format": "uuid"
    },
    "essay": {
      "type": "string"
    }
  },
  "required": [
    "clientId",
    "clientSeq",
    "anchorToken",
    "elapsedMs",
    "questionId",
    "essay"
  ],
  "additionalProperties": false
}
```

### AnswerChangeInput
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/ReadingChange"
    },
    {
      "$ref": "#/components/schemas/WritingChange"
    }
  ]
}
```

### SyncInput
```json
{
  "type": "object",
  "properties": {
    "operationKey": {
      "type": "string",
      "minLength": 1,
      "maxLength": 128
    },
    "changes": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/AnswerChangeInput"
      }
    }
  },
  "required": [
    "operationKey",
    "changes"
  ],
  "additionalProperties": false
}
```

### SubmitInput
```json
{
  "type": "object",
  "properties": {
    "operationKey": {
      "type": "string",
      "minLength": 1,
      "maxLength": 128
    },
    "changes": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/AnswerChangeInput"
      }
    },
    "submissionType": {
      "type": "string",
      "enum": [
        "MANUAL",
        "AUTO"
      ]
    }
  },
  "required": [
    "operationKey",
    "changes",
    "submissionType"
  ],
  "additionalProperties": false
}
```

### SyncAck
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "endsAt": {
      "type": "string",
      "format": "date-time"
    },
    "serverNow": {
      "type": "string",
      "format": "date-time"
    },
    "closeAt": {
      "type": "string",
      "format": "date-time"
    },
    "anchorToken": {
      "anyOf": [
        {
          "type": "string",
          "minLength": 1,
          "maxLength": 2048
        },
        {
          "type": "null"
        }
      ]
    },
    "outcomes": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/ChangeOutcome"
      }
    }
  },
  "required": [
    "attemptId",
    "startedAt",
    "endsAt",
    "serverNow",
    "closeAt",
    "anchorToken",
    "outcomes"
  ],
  "additionalProperties": false
}
```

### ReadingScore
```json
{
  "type": "object",
  "properties": {
    "rawCorrect": {
      "type": "integer",
      "minimum": 0
    },
    "totalQuestions": {
      "type": "integer",
      "minimum": 1
    },
    "band": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    }
  },
  "required": [
    "rawCorrect",
    "totalQuestions",
    "band"
  ],
  "additionalProperties": false
}
```

### CriterionDraft
```json
{
  "type": "object",
  "properties": {
    "criterion": {
      "type": "string",
      "enum": [
        "TR",
        "CC",
        "LR",
        "GRA"
      ]
    },
    "score": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 9,
          "multipleOf": 0.5
        },
        {
          "type": "null"
        }
      ]
    },
    "comment": {
      "type": "string"
    }
  },
  "required": [
    "criterion",
    "score",
    "comment"
  ],
  "additionalProperties": false
}
```

### CriterionPublished
```json
{
  "type": "object",
  "properties": {
    "criterion": {
      "type": "string",
      "enum": [
        "TR",
        "CC",
        "LR",
        "GRA"
      ]
    },
    "score": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    },
    "comment": {
      "type": "string"
    }
  },
  "required": [
    "criterion",
    "score",
    "comment"
  ],
  "additionalProperties": false
}
```

### WritingDraftInput
```json
{
  "type": "object",
  "properties": {
    "scores": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionDraft"
      },
      "maxItems": 4,
      "uniqueItems": true
    }
  },
  "required": [
    "scores"
  ],
  "additionalProperties": false
}
```

### WritingPublishInput
```json
{
  "type": "object",
  "properties": {
    "scores": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionPublished"
      },
      "minItems": 4,
      "maxItems": 4,
      "uniqueItems": true,
      "allOf": [
        {
          "contains": {
            "properties": {
              "criterion": {
                "const": "TR"
              }
            },
            "required": [
              "criterion"
            ]
          },
          "minContains": 1,
          "maxContains": 1
        },
        {
          "contains": {
            "properties": {
              "criterion": {
                "const": "CC"
              }
            },
            "required": [
              "criterion"
            ]
          },
          "minContains": 1,
          "maxContains": 1
        },
        {
          "contains": {
            "properties": {
              "criterion": {
                "const": "LR"
              }
            },
            "required": [
              "criterion"
            ]
          },
          "minContains": 1,
          "maxContains": 1
        },
        {
          "contains": {
            "properties": {
              "criterion": {
                "const": "GRA"
              }
            },
            "required": [
              "criterion"
            ]
          },
          "minContains": 1,
          "maxContains": 1
        }
      ]
    }
  },
  "required": [
    "scores"
  ],
  "additionalProperties": false
}
```

### ReadingResult
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "GRADED"
      ]
    },
    "rawCorrect": {
      "type": "integer",
      "minimum": 0
    },
    "totalQuestions": {
      "type": "integer",
      "minimum": 1
    },
    "band": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    }
  },
  "required": [
    "attemptId",
    "skill",
    "status",
    "rawCorrect",
    "totalQuestions",
    "band"
  ],
  "additionalProperties": false
}
```

### WritingPendingResult
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "skill": {
      "type": "string",
      "enum": [
        "WRITING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "SUBMITTED"
      ]
    }
  },
  "required": [
    "attemptId",
    "skill",
    "status"
  ],
  "additionalProperties": false
}
```

### WritingPublishedResult
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "skill": {
      "type": "string",
      "enum": [
        "WRITING"
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "GRADED"
      ]
    },
    "band": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    },
    "publishedCriteria": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionPublished"
      },
      "minItems": 4,
      "maxItems": 4
    }
  },
  "required": [
    "attemptId",
    "skill",
    "status",
    "band",
    "publishedCriteria"
  ],
  "additionalProperties": false
}
```

### StudentResultDto
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/ReadingResult"
    },
    {
      "$ref": "#/components/schemas/WritingPendingResult"
    },
    {
      "$ref": "#/components/schemas/WritingPublishedResult"
    }
  ],
  "description": "Student-visible status: SUBMITTED for unpublished Writing, GRADED for visible results (including published Writing)."
}
```

### AttemptStatusView
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "endsAt": {
      "type": "string",
      "format": "date-time"
    },
    "serverNow": {
      "type": "string",
      "format": "date-time"
    },
    "closeAt": {
      "type": "string",
      "format": "date-time"
    },
    "anchorToken": {
      "anyOf": [
        {
          "type": "string",
          "minLength": 1,
          "maxLength": 2048
        },
        {
          "type": "null"
        }
      ]
    },
    "status": {
      "type": "string",
      "enum": [
        "IN_PROGRESS",
        "SUBMITTED"
      ]
    },
    "resultStatus": {
      "type": "string",
      "enum": [
        "PENDING",
        "GRADED"
      ]
    },
    "submittedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    },
    "submissionType": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "MANUAL",
            "AUTO"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "submitSource": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "MANUAL",
            "CLIENT_TIMEOUT",
            "SERVER_CLOSE"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "canEdit": {
      "type": "boolean"
    },
    "answers": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/AnswerSnapshot"
      }
    },
    "result": {
      "$ref": "#/components/schemas/StudentResultDto"
    }
  },
  "required": [
    "attemptId",
    "startedAt",
    "endsAt",
    "serverNow",
    "closeAt",
    "anchorToken",
    "status",
    "resultStatus",
    "submittedAt",
    "submissionType",
    "submitSource",
    "canEdit",
    "answers"
  ],
  "additionalProperties": false,
  "description": "DB projection; result only when submitted; answers only while in_progress (including grace); no answer keys or draft grade. Closed status has empty answers and null anchorToken.",
  "allOf": [
    {
      "if": {
        "properties": {
          "status": {
            "const": "SUBMITTED"
          }
        }
      },
      "then": {
        "required": [
          "result"
        ],
        "properties": {
          "canEdit": {
            "const": false
          },
          "anchorToken": {
            "type": "null"
          },
          "answers": {
            "maxItems": 0
          },
          "submittedAt": {
            "type": "string",
            "format": "date-time"
          },
          "submissionType": {
            "type": "string",
            "enum": [
              "MANUAL",
              "AUTO"
            ]
          },
          "submitSource": {
            "type": "string",
            "enum": [
              "MANUAL",
              "CLIENT_TIMEOUT",
              "SERVER_CLOSE"
            ]
          }
        }
      },
      "else": {
        "not": {
          "required": [
            "result"
          ]
        },
        "properties": {
          "resultStatus": {
            "const": "PENDING"
          },
          "submittedAt": {
            "type": "null"
          },
          "submissionType": {
            "type": "null"
          },
          "submitSource": {
            "type": "null"
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "canEdit": {
            "const": true
          }
        }
      },
      "then": {
        "properties": {
          "anchorToken": {
            "type": "string",
            "minLength": 1,
            "maxLength": 2048
          }
        }
      },
      "else": {
        "properties": {
          "anchorToken": {
            "type": "null"
          }
        }
      }
    }
  ]
}
```

### SubmitResult
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "submittedAt": {
      "type": "string",
      "format": "date-time"
    },
    "submissionType": {
      "type": "string",
      "enum": [
        "MANUAL",
        "AUTO"
      ]
    },
    "submitSource": {
      "type": "string",
      "enum": [
        "MANUAL",
        "CLIENT_TIMEOUT",
        "SERVER_CLOSE"
      ]
    },
    "result": {
      "$ref": "#/components/schemas/StudentResultDto"
    },
    "outcomes": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/ChangeOutcome"
      }
    }
  },
  "required": [
    "attemptId",
    "submittedAt",
    "submissionType",
    "submitSource",
    "result",
    "outcomes"
  ],
  "additionalProperties": false
}
```

### TeacherWritingDto
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "essay": {
      "type": "string"
    },
    "wordCount": {
      "type": "integer",
      "minimum": 0
    },
    "gradeStatus": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "DRAFT",
            "PUBLISHED"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "criteria": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionDraft"
      },
      "maxItems": 4
    },
    "overallBand": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 9,
          "multipleOf": 0.5
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "attemptId",
    "essay",
    "wordCount",
    "gradeStatus",
    "criteria",
    "overallBand"
  ],
  "additionalProperties": false
}
```

### WritingGradeView
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "graderId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "DRAFT",
        "PUBLISHED"
      ]
    },
    "criteria": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionDraft"
      },
      "maxItems": 4
    },
    "overallBand": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 9,
          "multipleOf": 0.5
        },
        {
          "type": "null"
        }
      ]
    },
    "updatedAt": {
      "type": "string",
      "format": "date-time"
    },
    "publishedAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "attemptId",
    "graderId",
    "status",
    "criteria",
    "overallBand",
    "updatedAt",
    "publishedAt"
  ],
  "additionalProperties": false
}
```

### ReviewQuestion
```json
{
  "type": "object",
  "properties": {
    "questionId": {
      "type": "string",
      "format": "uuid"
    },
    "number": {
      "type": "integer",
      "minimum": 1
    },
    "studentAnswer": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ]
    },
    "correctAnswers": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "minItems": 1
    },
    "correct": {
      "type": "boolean"
    }
  },
  "required": [
    "questionId",
    "number",
    "studentAnswer",
    "correctAnswers",
    "correct"
  ],
  "additionalProperties": false
}
```

### ReadingReviewDto
```json
{
  "type": "object",
  "properties": {
    "attemptId": {
      "type": "string",
      "format": "uuid"
    },
    "questions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/ReviewQuestion"
      }
    }
  },
  "required": [
    "attemptId",
    "questions"
  ],
  "additionalProperties": false
}
```

### AIRequest
```json
{
  "type": "object",
  "properties": {
    "operationKey": {
      "type": "string",
      "minLength": 1,
      "maxLength": 128
    }
  },
  "required": [
    "operationKey"
  ],
  "additionalProperties": false
}
```

### AIJobAck
```json
{
  "type": "object",
  "properties": {
    "jobId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "PENDING",
        "RUNNING",
        "SUCCEEDED",
        "FAILED"
      ]
    },
    "requestedAt": {
      "type": "string",
      "format": "date-time"
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "jobId",
    "status",
    "requestedAt",
    "expiresAt"
  ],
  "additionalProperties": false
}
```

### AIIssue
```json
{
  "type": "object",
  "properties": {
    "type": {
      "type": "string",
      "enum": [
        "GRAMMAR",
        "VOCABULARY"
      ]
    },
    "quote": {
      "type": "string",
      "minLength": 1
    },
    "explanation": {
      "type": "string",
      "minLength": 1
    }
  },
  "required": [
    "type",
    "quote",
    "explanation"
  ],
  "additionalProperties": false
}
```

### AISuggestionView
```json
{
  "type": "object",
  "properties": {
    "scores": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/CriterionPublished"
      },
      "minItems": 4,
      "maxItems": 4
    },
    "issues": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/AIIssue"
      }
    }
  },
  "required": [
    "scores",
    "issues"
  ],
  "additionalProperties": false
}
```

### AIJobPending
```json
{
  "type": "object",
  "properties": {
    "jobId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "PENDING",
        "RUNNING"
      ]
    },
    "requestedAt": {
      "type": "string",
      "format": "date-time"
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "jobId",
    "status",
    "requestedAt",
    "expiresAt"
  ],
  "additionalProperties": false
}
```

### AIJobSucceeded
```json
{
  "type": "object",
  "properties": {
    "jobId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "SUCCEEDED"
      ]
    },
    "requestedAt": {
      "type": "string",
      "format": "date-time"
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    },
    "suggestion": {
      "$ref": "#/components/schemas/AISuggestionView"
    }
  },
  "required": [
    "jobId",
    "status",
    "requestedAt",
    "expiresAt",
    "suggestion"
  ],
  "additionalProperties": false
}
```

### AIJobFailed
```json
{
  "type": "object",
  "properties": {
    "jobId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "FAILED"
      ]
    },
    "requestedAt": {
      "type": "string",
      "format": "date-time"
    },
    "expiresAt": {
      "type": "string",
      "format": "date-time"
    },
    "errorCode": {
      "type": "string",
      "enum": [
        "AI_TIMEOUT",
        "AI_UNAVAILABLE",
        "AI_INVALID_RESULT",
        "AI_BUDGET_EXCEEDED"
      ]
    }
  },
  "required": [
    "jobId",
    "status",
    "requestedAt",
    "expiresAt",
    "errorCode"
  ],
  "additionalProperties": false
}
```

### AIJobView
```json
{
  "oneOf": [
    {
      "$ref": "#/components/schemas/AIJobPending"
    },
    {
      "$ref": "#/components/schemas/AIJobSucceeded"
    },
    {
      "$ref": "#/components/schemas/AIJobFailed"
    }
  ]
}
```

### StudentHome
```json
{
  "type": "object",
  "properties": {
    "dueAssignments": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/StudentAssignment"
      }
    },
    "upcomingSessions": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/SessionView"
      }
    }
  },
  "required": [
    "dueAssignments",
    "upcomingSessions"
  ],
  "additionalProperties": false
}
```

### DashboardRow
```json
{
  "type": "object",
  "properties": {
    "assignmentId": {
      "type": "string",
      "format": "uuid"
    },
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    },
    "eligibleCount": {
      "type": "integer",
      "minimum": 0
    },
    "submittedCount": {
      "type": "integer",
      "minimum": 0
    },
    "submissionRate": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 1
        },
        {
          "type": "null"
        }
      ]
    },
    "meanBand": {
      "anyOf": [
        {
          "type": "number",
          "minimum": 0,
          "maximum": 9
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "assignmentId",
    "title",
    "eligibleCount",
    "submittedCount",
    "submissionRate",
    "meanBand"
  ],
  "additionalProperties": false
}
```

### ClassDashboard
```json
{
  "type": "object",
  "properties": {
    "classId": {
      "type": "string",
      "format": "uuid"
    },
    "assignments": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/DashboardRow"
      }
    }
  },
  "required": [
    "classId",
    "assignments"
  ],
  "additionalProperties": false
}
```

### ProgressPoint
```json
{
  "type": "object",
  "properties": {
    "assignmentId": {
      "type": "string",
      "format": "uuid"
    },
    "submittedAt": {
      "type": "string",
      "format": "date-time"
    },
    "skill": {
      "type": "string",
      "enum": [
        "READING",
        "WRITING"
      ]
    },
    "band": {
      "type": "number",
      "minimum": 0,
      "maximum": 9,
      "multipleOf": 0.5
    }
  },
  "required": [
    "assignmentId",
    "submittedAt",
    "skill",
    "band"
  ],
  "additionalProperties": false
}
```

### StudentProgress
```json
{
  "type": "object",
  "properties": {
    "studentId": {
      "type": "string",
      "format": "uuid"
    },
    "points": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/ProgressPoint"
      }
    }
  },
  "required": [
    "studentId",
    "points"
  ],
  "additionalProperties": false
}
```

### NotificationView
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid"
    },
    "assignmentId": {
      "type": "string",
      "format": "uuid"
    },
    "attemptId": {
      "anyOf": [
        {
          "type": "string",
          "format": "uuid"
        },
        {
          "type": "null"
        }
      ]
    },
    "type": {
      "type": "string",
      "enum": [
        "ASSIGNMENT_CREATED",
        "WRITING_GRADE_PUBLISHED",
        "DEADLINE_REMINDER"
      ]
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    },
    "readAt": {
      "anyOf": [
        {
          "type": "string",
          "format": "date-time"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "id",
    "assignmentId",
    "attemptId",
    "type",
    "createdAt",
    "readAt"
  ],
  "additionalProperties": false
}
```

### AnswerSnapshot
```json
{
  "type": "object",
  "properties": {
    "questionId": {
      "type": "string",
      "format": "uuid"
    },
    "value": {
      "anyOf": [
        {
          "type": "string"
        },
        {
          "type": "null"
        }
      ]
    },
    "markedForReview": {
      "type": "boolean"
    },
    "clientTs": {
      "type": "string",
      "format": "date-time"
    },
    "clientSeq": {
      "type": "integer",
      "minimum": 1
    },
    "serverUpdatedAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": [
    "questionId",
    "value",
    "markedForReview",
    "clientTs",
    "clientSeq",
    "serverUpdatedAt"
  ],
  "additionalProperties": false,
  "description": "Canonical committed answer; Writing value is essay text, markedForReview=false. No key/correctness/score."
}
```

### ChangeOutcome
```json
{
  "type": "object",
  "properties": {
    "clientId": {
      "type": "string",
      "format": "uuid"
    },
    "clientSeq": {
      "type": "integer",
      "minimum": 1
    },
    "questionId": {
      "type": "string",
      "format": "uuid"
    },
    "status": {
      "type": "string",
      "enum": [
        "APPLIED",
        "DUPLICATE",
        "SUPERSEDED",
        "REJECTED"
      ]
    },
    "code": {
      "anyOf": [
        {
          "type": "string",
          "enum": [
            "CHANGE_AFTER_CUTOFF",
            "INVALID_ANCHOR",
            "INVALID_ANSWER",
            "SEQUENCE_CONFLICT",
            "TIMESTAMP_CONFLICT",
            "FUTURE_TIMESTAMP"
          ]
        },
        {
          "type": "null"
        }
      ]
    },
    "canonical": {
      "anyOf": [
        {
          "$ref": "#/components/schemas/AnswerSnapshot"
        },
        {
          "type": "null"
        }
      ]
    }
  },
  "required": [
    "clientId",
    "clientSeq",
    "questionId",
    "status",
    "code",
    "canonical"
  ],
  "additionalProperties": false,
  "description": "One outcome per input change; canonical is final committed row for this question after batch, or null if unavailable/not authorized. Rejected invalid question must not reveal existence outside exam.",
  "allOf": [
    {
      "if": {
        "properties": {
          "status": {
            "enum": [
              "APPLIED",
              "DUPLICATE"
            ]
          }
        }
      },
      "then": {
        "properties": {
          "code": {
            "type": "null"
          },
          "canonical": {
            "$ref": "#/components/schemas/AnswerSnapshot"
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "status": {
            "const": "REJECTED"
          }
        }
      },
      "then": {
        "properties": {
          "code": {
            "type": "string",
            "enum": [
              "CHANGE_AFTER_CUTOFF",
              "INVALID_ANCHOR",
              "INVALID_ANSWER",
              "SEQUENCE_CONFLICT",
              "FUTURE_TIMESTAMP"
            ]
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "status": {
            "const": "SUPERSEDED"
          }
        }
      },
      "then": {
        "properties": {
          "code": {
            "anyOf": [
              {
                "type": "string",
                "enum": [
                  "TIMESTAMP_CONFLICT"
                ]
              },
              {
                "type": "null"
              }
            ]
          },
          "canonical": {
            "$ref": "#/components/schemas/AnswerSnapshot"
          }
        }
      }
    }
  ]
}
```

## 7. Business protocols

### 7.1. Identity, classroom, content and assignment
- Register creates users + org_members + auth_sessions atomic. Login checks active default org membership. Session role always derived from server, user email globally unique lower(email). Teacher owner via classes.owner_id/exams.owner_id; Student access via active enrollments, own Attempt and permitted archived history. Archive/remove guarded per ASM-01/02/07; rejoin reactivates same row. Audit for regenerate code, remove Student and publish grade; no secret/essay in audit. ClassSession title internal default as above; API-15 lists sessions with ends_at > DB now, each with className; API-06 adds all sessions of the class for its Teacher owner; note only after ends_at; notes unique per session/student. No meeting integration.
- Whole-tree draft accepts incomplete data; publish validates Reading 1–3 passages, ≥1 question, mandatory fields and key per question, Writing non-empty prompt/minWords positive. UI inherits type, confirms destructive type switch, highlights invalid questions and jumps to first; server renumbers continuously. `passages` → `exam_sections` reading_passage; writing → one writing_task section + internal question_group + one essay question (stable `essayQuestionId` in SafeWritingExam). Type mapping MULTIPLE_CHOICE→mcq_single, TRUE_FALSE_NOT_GIVEN (TFNG/YNNG variant)→tfng, GAP_FILL→gap_fill, MATCHING_HEADINGS→matching_heading. Stable wire option/heading UUIDs mapped to ERD JSONB keys (persist ID alongside display key A/B/... or roman heading; no positional remapping after lock). `sharedContent` maps question_groups.shared_content; placeholder must refer to same group, each blank one gap_fill; no answers in shared text metadata. Teacher keys in question_keys only; Student safe DTO no JOIN key. Exam draft UUIDs for new nodes, validate ownership, transaction renumber; lock after assignment except title. Matching Headings optional; no new route.
- `AssignmentInput.deadline`→assignments.due_at; opensAt/durationMinutes map directly. Validate deadline > opensAt, duration positive, Teacher owner class/exam same org, active class, published exam, band scale for exact question count. Band configuration stable while assigned; no linear normalization or fabricated band scale. No extension/cancel API. Late join eligible in open window. StudentAssignment projection: GRADED if result graded; SUBMITTED if closed pending; OPEN if in_progress including grace or eligible time window with no attempt; NOT_OPEN before opensAt; OVERDUE after deadline if never started. canStartOrResume derived separately; active access mandatory. Archive history read-only; no new start. Teacher submissions may read draft grades but Student never does.

### 7.2. Attempt protocol — FR-TAKE-01/04/06/07/08/09/10, NFR-REL-01..03, NFR-TIME-01..02, BR-TAKE-02..06

**Time / first start / resume:** API-28 takes operationKey; transaction unique `(assignment_id,student_id)`; first start sets startedAt from DB and endsAt=min(startedAt+duration,deadline), closeAt=endsAt+30s; 201 first create; 200 existing in_progress before endsAt, same ID/times and all committed answers/flags. Never clear answers or grant extra time. Retry with same key doesn't create a second Attempt. First start (not resume) requires the current session to remain valid for at least durationMinutes + 30s; otherwise 401 REAUTH_REQUIRED and no Attempt is created (NFR-SEC-01, BR-AUTH-05, FRD §2.3). At exactly deadline first start permitted with 0s; no editing or new anchor; submit/worker closes. Existing expired/closed 409, client reads API-31. Both create/resume return safe exam only. Example: start 20:00, 60 minutes, deadline 22:00; reload 20:20, same five answers, endsAt 21:00 and remaining ~40 min (online ≤2s error). Assignment deadline + 30s grace controls answer release (FR-GRD-06, NFR-SEC-02), not endsAt.

**Anchor (wire decision, ASM-API-09):** anchorToken is an opaque signed server-issued token, contains org/user/attempt, anchor issue DB time and endsAt, integrity protected; no secrets in JSON. Return serverNow equal to anchor issue DB time when issued; estimate network RTT and use monotonic elapsed for countdown. Fresh token from API-28/31 (also API-29 while edit allowed); null at/after endsAt or closed. The token is not an auth session; every use requires current valid cookie and ownership; bind to same attempt and immutable cutoff; old valid anchors may be used for previously recorded pending changes until closeAt, including after reauth. ClientId UUID identifies a browser/client instance, persisted with pending entries, sequence strictly increases per client; new device has independent sequence. Pending entries preserve original token and elapsedMs; server derives clientTs = signed issue time + elapsedMs. Server validates signature/scope/cutoff, no future clientTs beyond admission DB time, nonnegative elapsed, and question/type. DB admission uses trusted DB clock, not client wall-clock. Timestamp precision milliseconds; `serverUpdatedAt` is separate commit timestamp. Signed anchors reduce clock manipulation but cannot prove honesty of elapsedMs on tampered offline browser. Never trust client-supplied remainingTime or use it to update startedAt/endsAt. Offline cold reload with lost monotonic continuity: restore cached local answers, lock edits until reliable anchor available; not a proven full offline timer solution. Token signing key and journal retention pending operational agreement; no new ERD table assumed.

**Payload and order:** ReadingChange carries full current row (value nullable to clear, markedForReview required), WritingChange carries complete essay + stable essayQuestionId as questionId; flags false for essay. Full-row snapshot avoids ambiguous per-field merge; simultaneous edits to same question across devices resolved as one row, not text merging. Within a batch reject reuse of (clientId,clientSeq) for different payload; gaps allowed because each change is complete, no global contiguous ACK. Persist operation identity for retries; same client sequence reused with different payload rejected SEQUENCE_CONFLICT where durable journal available. For each valid row, upsert `attempt_answers` only if candidate clientTs > stored clientTs. Equal timestamp & equivalent payload → DUPLICATE; equal timestamp differing payload → SUPERSEDED with TIMESTAMP_CONFLICT, keep committed row (SA ASM-08/09); lower timestamp → SUPERSEDED, no overwrite. Newer → APPLIED. Do not compare clientSeq across clients. Process batch in transaction with Attempt row lock; return one outcome per input in input order, `canonical` is final committed row for that question (not interim row), null for invalid/unknown question with no authorized canonical. REJECTED code nonnull; APPLIED/DUPLICATE code null, SUPERSEDED code null or TIMESTAMP_CONFLICT. A later batch can still supersede ACK; UI merge canonical without replacing a newer local pending change. ACK after commit; drop only acknowledged applied/duplicate/superseded or explicitly rejected entry after user-visible error handling. No correctness/answer key in any ACK. The API contract requires durable same-key and sequence checks; ERD lacks journal/client identity persistence, see §9 blocker. Row-level conditional upsert is already supported by ERD.

**Offline / recovery:** local write each change ≤1s; batch scheduled early enough for server commit ≤10s online; when offline banner and pending journal in IndexedDB. Before pagehide/reload/leave best-effort persist and fetch keepalive with session+Origin, no assumption network succeeds; do not clear pending without ACK. Service Worker cache shell/assets, private safe exam snapshot/draft scoped org/user/attempt; no shared HTTP caching. Reload online or other device calls API-28, reconcile canonical answers with valid local pending per question; API-29 flush. Reconnect same Attempt calls API-31, reanchor and merge then sync ≤10s when permitted. Reauth same account after 401 uses API-02 then API-28/31, no new time. Offline cached reload only on device already loaded safe data, preserve answers and provisional timer only if reliable elapsed continuity; otherwise lock edits, reconnect, reanchor. Another device cannot obtain unsynced local data. Explicit logout clears private cache after warning/flush; closed ACK or lost authorization purge draft. UI timer warning ≤5 min; Reading nav/review flags, Writing word count; no HTTP endpoint for UI-only controls.

**Submit / worker:** API-30 final pending rows (including offline changes), same validation and LWW; lock editor at endsAt. In `[endsAt, closeAt]` accept only pending created strictly before endsAt and DB admission ≤ closeAt (BR-TAKE-06; ERD ≤ differs, SA ASM-09 uses strict). Exactly at endsAt edit rejected; no new admission after closeAt (409 GRACE_EXPIRED). Before cutoff manual intent maps MANUAL; AUTO intent valid only at/after endsAt, reject premature AUTO via 422 VALIDATION_ERROR; in grace manual confirmation may finish pending, maps CLIENT_TIMEOUT because cutoff already reached. Worker maps SERVER_CLOSE. API submissionType projection MANUAL or AUTO; submitSource distinguishes three DB sources. Finalize once transaction with Reading scoring or Writing pending. Invalid rows rejected individually; return explicit outcomes and result, UI warns lost edits; blank/under minWords allowed with confirmation. For concurrent submit vs worker, serialize using Attempt lock, recheck state; admission receipt timestamp and pending journal must survive queue/crash; worker drains timely admitted operations before closing, but no indefinite waits. At closeAt editing and new admissions prohibited even if worker late; DB transaction rechecks valid receipt, first successful finalization wins; already closed same operationKey authorized replay, different key 409, API-31 recover outcome. Worker retries overdue attempts on restart; no public scheduler endpoint. Exact durable receipt/operation persistence unresolved under ERD v1 (ASM-24); cannot guarantee crash-safe boundary until schema approved.

**Status mapping:** DB attempts.status in_progress/submitted → API status IN_PROGRESS/SUBMITTED; result_status pending/graded → PENDING/GRADED. submit_source manual/client_timeout/server_close → MANUAL/CLIENT_TIMEOUT/SERVER_CLOSE. API-31 answers only while in_progress including grace, canEdit only before endsAt, null anchor when no editing; closed result provided, answers empty. StudentResultDto status SUBMITTED for Writing pending, GRADED for scored Reading/published Writing. WritingGrade status DRAFT/PUBLISHED is separate, no Attempt PUBLISHED state. StudentAssignment status distinct from DB state. DB now source for all checks; issue token fresh on status only when permitted. No leaked keys before deadline + 30s grace.

### 7.3. Grading, AI, dashboard, notification
- Reading MCQ/TFNG/YNNG exact; gap fill NFC, trim, collapse whitespace, curly apostrophe to straight, case-insensitive; over word limit incorrect, blank wrong. Grade frozen answers; is_correct/score stored, raw_score/max_score/band projected; lookup band_scales for exact total_questions, config supplied by group; no fabricated conversion. API-35 summary only. API-36 own submitted Reading and DB now strictly > assignment.deadline + 30s grace (FR-GRD-06, NFR-SEC-02); only then key/correctness. Student safe exam DTO never key even after deadline.
- Writing essay normalized CRLF→LF on submit; shared FE/BE word count (server recomputes, whitespace baseline; edge cases test). grades/grade_items unique rubric TR/CC/LR/GRA, scores 0–9 step .5; draft may incomplete; publish requires four, exact arithmetic roundHalfUp(2*mean)/2; examples 6.125→6, 6.25→6.5, 6.625→6.5, 6.75→7. Publish writes grader_id, published_at, band projection, result_status graded and audit atomic; draft pending. No post-publish edit. Optional AI notes only; no inline Teacher annotation API. AI queued→PENDING, running→RUNNING, succeeded→SUCCEEDED, failed/timeout→FAILED; ≤300ms ack, 90s total, ≤2 retry invalid output, score/quote validate; reuse succeeded same org/target/requester/input hash and prompt version, active same job reused, manual retry failed new key. Never auto apply official rubric; manual unaffected. cost_usd/tokens budget <10 USD; warning at $5 per feasibility report, provider not selected; mock test.
- Dashboard ASM-14: denominator distinct active enrollment at read UNION students submitted to assignment; not historical snapshot, may change after rejoin/removal; numerator submitted incl AUTO, zero denominator null, mean visible bands only. Teacher owner can see historical submitted, Student only own allowed history. Progress sorted submittedAt; CSV fixed fields assignmentId,studentId,fullName,skill,submittedAt,band; empty unpublished, formula prefix neutralization, quote UTF-8. Notification in-app assignment/published Writing/deadline <24h once per recipient/assignment, only authorized active enrollment; dedupe_key unique and transaction/durable event; markRead idempotent. No email/Zalo.

### 7.4. ERD mapping and ownership (24 tables ERD v1 + idempotency_keys)
| Domain / tables | Owner | Contract linkage |
|---|---|---|
| organizations, users, org_members, auth_sessions | AuthManagement | API-01..03; scope every protected route |
| classes, enrollments, class_sessions, session_notes | ClassManagement | API-04..17 |
| exams, exam_sections, question_groups, questions, question_keys | ExamManagement | API-18..24, API-28 safe projection, API-36 via Grading port |
| band_scales | GradingManagement | API-24/30/35; exact question-count scale |
| assignments | AssignmentManagement | API-24..27/39 |
| attempts, attempt_answers | AttemptManagement | API-28..31; grading projections via ports |
| grades, grade_items, grade_annotations | GradingManagement | API-32..38; annotations only optional AI |
| ai_jobs | GradingManagement | API-37/38; BackgroundJobs claims |
| notifications | NotificationManagement | API-43/44; dedupe |
| audit_logs | WebApi (shared audit writer) | API-09/13/34 internal transaction |
| media_files | ExamManagement (reserved Phase 2) | No MVP API |
| idempotency_keys (v1.1.1, ngoài ERD v1) | WebApi (shared idempotency store) | Header Idempotency-Key API-04/09/14/18/24/34; body operationKey API-28/29/30/37; replay response và 409 IDEMPOTENCY_CONFLICT |
DashboardManagement read ports only; BackgroundJobs internal scheduling. WebFrontend owns local data, WebApi HTTP projection. No extra approved ERD tables; changes require ERD owner review.

### 7.5. Contract acceptance tests (planned, not executed)
| ID | Scenario / endpoints | Expected |
|---|---|---|
| T-API-01 | 01–03 register/login/logout | Org membership atomic, cookie 24h, duplicate 409, bad credentials 401, revoked 401 |
| T-API-02 | all protected | Cross-org/class/actor rejected, no leaked data, Origin mismatch 403 |
| T-API-03 | 04–17 class/notes | Code invalidation, duplicate/rejoin same enrollment, archive/remove active guards, note after session only; API-06 Teacher sessions, API-15 className and in-progress sessions |
| T-API-04 | 18–24 author/publish/assign | Incomplete draft allowed, publish invalid field path, continuous numbers, lock content, correct scale or 503 |
| T-API-05 | 25/26/39 projection | OPEN during grace, canStartOrResume false, no draft/key |
| T-API-06 | 28 first start and reload | 201 then 200 same ID/times, five answers retained, 20:20 remaining 40min ±2s online |
| T-API-07 | 29/31 offline and reconnect | local ≤1s; server ≤10s connected; same Attempt, no timer extension |
| T-API-08 | 28/29/31 two devices | older packet SUPERSEDED; equal different payload TIMESTAMP_CONFLICT; independent client seq; cleared value null and flag persisted |
| T-API-09 | 02/28/29/31 session expiry | 401 retains local scoped; same user reauth resume, different user denied; first start with session < duration + 30s → 401 REAUTH_REQUIRED, no Attempt |
| T-API-10 | 28/29/31 offline reload | cache/draft restore, no new timer; lock if no trustworthy anchor; exact offline timer acceptance remains open |
| T-API-11 | 29/30/31 time & race | wall-clock edit no extension; strict cutoff; receipt closeAt inclusive, after grace reject; concurrent worker finalizes once, crash replay test blocked pending journal |
| T-API-12 | 28/30/31/35/36 | no correctness/key before deadline + 30s grace, safe exam always no key, Writing draft hidden |
| T-API-13 | 32–34 | four rubric scores required publish, half-band examples, draft pending, audit/publish atomic |
| T-API-14 | 37/38 | reused job, 202≤300ms, 90s timeout, 2 retry invalid, manual unaffected, budget |
| T-API-15 | 39–44 | scoped dashboard denominator/mean, CSV safety, notification dedup |
| T-API-16 | deployment/CI | p95<500ms 50×20; dashboard<1s; 4G load<2s SHOULD; WCAG AA SHOULD; coverage≥60%, review, secret scan, public URL and demo seed 1 Teacher/2 classes/15 Students/3 exams |


## 8. Requirements traceability — source SRS
43 FR + 18 NFR; ID and priority from final DOCX tables. FR-AUTH-03 applies to all protected endpoints. UI/internal controls need no public endpoint.

| ID | Priority | Endpoint / design / test |
|---|---|---|
| FR-AUTH-01 | MUST | API-01 |
| FR-AUTH-02 | MUST | API-02, API-03 |
| FR-AUTH-03 | MUST | All protected; org scope + role/ownership; T-API-02 |
| FR-CLS-01 | MUST | API-04, API-05, API-06, API-07, API-08 |
| FR-CLS-02 | MUST | API-09 |
| FR-CLS-03 | MUST | API-05, API-06, API-10, API-11 |
| FR-CLS-04 | MUST | API-12, API-13 |
| FR-CLS-05 | MUST | API-06, API-14 |
| FR-CLS-06 | MUST | API-15 |
| FR-CLS-07 | SHOULD | API-16, API-17 |
| FR-EXM-01 | MUST | API-18, API-20, API-21 |
| FR-EXM-02 | MUST | API-20, API-21 |
| FR-EXM-03 | MUST | API-18, API-20, API-21 |
| FR-EXM-04 | MUST | API-19, API-21, API-22, API-23 |
| FR-EXM-05 | MUST | API-21 |
| FR-EXM-06 | SHOULD | API-21, API-22 |
| FR-ASG-01 | MUST | API-24 |
| FR-ASG-02 | MUST | API-26, API-28 |
| FR-ASG-03 | MUST | API-25, API-26 |
| FR-ASG-04 | MUST | API-25, API-27 |
| FR-TAKE-01 | MUST | API-28 |
| FR-TAKE-02 | MUST | WebFrontend split/resize/scroll E2E |
| FR-TAKE-03 | MUST | WebFrontend question nav E2E |
| FR-TAKE-04 | MUST | API-28, API-31 |
| FR-TAKE-05 | MUST | WebFrontend writing editor/word count E2E |
| FR-TAKE-06 | MUST | API-29 |
| FR-TAKE-07 | MUST | API-02/28/29/30/31; T-API-06/08/09/10 |
| FR-TAKE-08 | MUST | API-30 |
| FR-TAKE-09 | MUST | API-30/31 + BackgroundJobs; T-API-11 |
| FR-TAKE-10 | MUST | API-29 + frontend review flags |
| FR-GRD-01 | MUST | API-30, API-35 |
| FR-GRD-02 | MUST | API-32 |
| FR-GRD-03 | MUST | API-32, API-33, API-34 |
| FR-GRD-04 | MUST | API-33, API-34 |
| FR-GRD-05 | MUST | API-33, API-34, API-35 |
| FR-GRD-06 | MUST | API-36 |
| FR-GRD-07 | SHOULD | API-37, API-38 |
| FR-DSH-01 | MUST | API-39 |
| FR-DSH-02 | SHOULD | API-40 |
| FR-DSH-03 | SHOULD | API-41 |
| FR-DSH-04 | SHOULD | API-42 |
| FR-NTF-01 | SHOULD | API-43/44 + internal assignment/publish event |
| FR-NTF-02 | SHOULD | API-43/44 + internal reminder job |
| NFR-REL-01 | MUST | API-29; IndexedDB ≤1s/server ≤10s; T-API-07 |
| NFR-REL-02 | MUST | API-29/31 + offline UI; T-API-07 |
| NFR-REL-03 | MUST | API-02/28/29/30/31 + local cache/merge; T-API-06/08/09/10 |
| NFR-TIME-01 | MUST | API-28/29/30/31; immutable DB clock; T-API-11 |
| NFR-TIME-02 | MUST | API-29/30/31 + BackgroundJobs; T-API-11 |
| NFR-PERF-01 | MUST | API-02/28/29/30; p95 load; T-API-16 |
| NFR-PERF-02 | SHOULD | API-37/38; T-API-14 |
| NFR-SEC-01 | MUST | API-01..03, API-28 (REAUTH_REQUIRED); salted hash/expiry; T-API-01, T-API-09 |
| NFR-SEC-02 | MUST | API-28..31/35/36; T-API-12 |
| NFR-SEC-03 | MUST | CI secret scan/config; T-API-16 |
| NFR-SEC-04 | SHOULD | API-37/38; T-API-14 |
| NFR-USA-01 | MUST | WebFrontend desktop 1280×720, timer/name and Reading nav; UI review |
| NFR-MNT-01 | MUST | CI coverage/review; T-API-16 |
| NFR-MNT-02 | MUST | OpenAPI v1.1 + deployment diff; T-API-16 |
| NFR-DEP-01 | MUST | Public URL and seed; T-API-16 |
| NFR-PERF-03 | SHOULD | WebFrontend safe exam load 4G; T-API-16 |
| NFR-PERF-04 | SHOULD | API-39..42; T-API-16 |
| NFR-USA-02 | SHOULD | WebFrontend WCAG AA and labels; T-API-16 |

### Use cases / Sequence handoff
| UC | API-ID |
|---|---|
| UC-01 | 01..03, reauth during exam |
| UC-02 | 04..09,12..14,16 SHOULD |
| UC-03 | 05/06/10/11/15/17 SHOULD |
| UC-04 | 18..23 |
| UC-05 | 05/19/24..27 |
| UC-06 | 25/26/28..31 + offline cache/worker |
| UC-07 | 27/32..34/37/38 SHOULD |
| UC-08 | 35/36 |
| UC-09 design extension | 39..42 |
| NTF extensions | 43/44 + internal jobs |

## 9. Assumptions, blockers and review gate
All SA v1.2 ASM-01..26 apply. Do not carry over CD-specific assumptions from old Class Diagram. The following are API design decisions, not additional requirements.

| ID | Decision |
|---|---|
| ASM-API-01 | Keep 44 route identities, rename startOrResume only; operation/controller/service metadata handoff, external CD not verified. |
| ASM-API-02 | Same-origin cookie/Origin/no additional auth endpoint; role/org from active membership, timezone response. |
| ASM-API-03 | Pagination, envelopes, limits, validation and error conventions §2. |
| ASM-API-04 | Scoped idempotency keys stored in `idempotency_keys` (v1.1.1); fresh start/resume snapshot on retry, immutable submit result replay; per-change sequence/receipt journal still not approved. |
| ASM-API-05 | Stable node/option IDs in JSONB, sharedContent template, stable essayQuestionId; no physical extra table; class sessions have no title. |
| ASM-API-06 | Full-row LWW per question, per-client seq not global, equal timestamp retains commit; explicit outcome ACK instead of contiguous prefix. |
| ASM-API-07 | AI poll every ~2s, reuse succeeded 200/queued 202, failure projected FAILED; feature flags deployment-side. |
| ASM-API-08 | CSV, notes, dashboard read-time denominator according to SA ASM-14/15. |
| ASM-API-09 | Signed opaque anchorToken, DB issue timestamp + elapsedMs, fresh on online status/resume; clientId UUID, no wall-clock trust; token not session. |
| ASM-API-10 | DB state and source projected separately; submissionType retained for client intent/compatibility, submitSource captures persisted distinction. |
| ASM-API-11 | v1.1.1: REAUTH_REQUIRED on first start; SessionView.className; API-15 endsAt > serverNow; API-06 Teacher sessions; answer release at deadline + 30s; idempotency_keys store. |

**Blockers / unresolved:** (1) ERD v1 lacks durable receipt/sequence journal (idempotency keys now stored in `idempotency_keys`, v1.1.1); signed anchor removes need for separate anchor table but key lifecycle and sequence/receipt persistence still need Tech Lead + ERD owner approval before migration. No claim full crash-safe replay or race handling implemented. (2) Offline cold reload without trusted elapsed continuity preserves answers but may lock editing; cannot guarantee exact ±2s or full offline recovery acceptance; cross-device unsynced data impossible to recover; tampered client timestamps cannot be proven. (3) exact band_scales values and question count config not supplied; API-24 Reading returns 503 READING_CONFIG_UNAVAILABLE if missing. (4) worker free hosting, latency, NFR, browser tests not verified. (5) overlapping assignment deadlines for reused exams may leak keys after earlier deadline; preserve per-assignment rule, avoid overlap until PO decision. (6) no post-publish correction/deadline extension/removal while active; retain approved SA assumptions rather than ERD proposals. (7) external Class Diagram not supplied, coordinate methods/types and DB mappings; no file edits. (8) ERD v1 may require identity for answer update journal and enrollment history; no extra table treated as approved.

**Handoff to Sequence Diagram v1.1:** preserve all 44 HTTP routes, API-28 startOrResume, 25/26/39 canStartOrResume, 28..31 new recovery/LWW fields, auth org scope and reauth, grade DB projection; SEQ-11/12/13/14 recovery/submit/worker, SEQ-00/01 auth, SEQ-10/18 status, add SEQ-20 recovery if useful. Include API-37 reuse 200/202 and worker. Do not use old reset/revision contract. No claims of coverage until sequence updated. Class owner align same Attempt ID, immutable time, org role, canonical answer metadata, full row update and method names; no Class Diagram edits.


**Static validation:** 44/44 unchanged method/path/API-ID; 44 unique operationIds; 101 JSON schemas (v1.1.1); 516 request/response/error examples valid by Draft 2020-12 + format checker (re-run 01/12/2026); 5/5 negative payloads rejected. Source requirements: 43 FR/18 NFR exact IDs/priorities. Not full OpenAPI validation, runtime integration test, or external Class Diagram alignment.

**Review gate:** AC-03 v1.1 awaiting approval. Sequence Diagram remains untouched.