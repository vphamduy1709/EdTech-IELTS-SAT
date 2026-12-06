# Implementation Plan: Class Management & Schedules (F02)

**Branch**: `002-classroom` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/002-classroom/spec.md`, `docs/architecture/overall-design.md` (§3.2), `docs/architecture/database-design.md` (§5)

## Summary

Triển khai toàn bộ nghiệp vụ Lớp học & Lịch học (`T-016` backend và `T-017` frontend): thêm 3 bảng Prisma (`classes`, `enrollments`, `class_sessions`), cài đặt 12 endpoints MUST (`API-04..15`) có kiểm tra quyền sở hữu phía server, và xây dựng giao diện quản lý lớp (Teacher), nhập mã 6 ký tự + xem lịch buổi học (Student).

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22, React 19 + Vite 6
- **Primary Dependencies**: Express 4, Prisma 6, `zod` (Backend); React Router, React Hook Form + Zod (Frontend)
- **Storage**: PostgreSQL via Prisma (`classes`, `enrollments`, `class_sessions`)
- **Testing**: Vitest + Supertest (`TC-005` + RBAC tests), Playwright (`TC-006`, `TC-007`)
- **Constraints**: `join_code` 6 ký tự bỏ `0/O/1/I/L`, lưu chữ hoa, so khớp case-insensitive; xóa mềm qua `removed_at` / `status='archived'`; lưu `starts_at`/`ends_at` kiểu `timestamptz` UTC.

## Constitution Check

- [x] Thuộc module `classroom` trong `backend/src/modules/classroom/` và feature `classroom` trong `frontend/src/features/classroom/`.
- [x] Tuân thủ API registry `API-04..15` trong `overall-design.md` §3.2.
- [x] Không làm `FR-CLS-07` (`API-16*`, `API-17*` là SHOULD, để sau Sprint 1).

## Project Structure

```text
backend/
├── prisma/schema.prisma                 # Thêm Class, Enrollment, ClassSession
└── src/modules/classroom/
    ├── classroom.routes.ts              # API-04..15
    ├── classroom.controller.ts
    ├── classroom.service.ts
    ├── classroom.schema.ts
    ├── joinCode.ts                      # Helper sinh mã 6 ký tự an toàn
    └── __tests__/
        └── classroom.test.ts            # Unit + Integration tests (TC-005 + phân quyền)

frontend/src/features/classroom/
├── classroom.api.ts
├── TeacherClassesPage.tsx               # Tạo/sửa/archive lớp, copy & tạo lại mã, roster, buổi học
├── StudentClassesPage.tsx               # Danh sách lớp, modal nhập mã 6 ký tự + xác nhận
├── UpcomingSessionsList.tsx             # Lịch buổi học sắp tới + link Meet/Zoom
└── __tests__/
    └── classroom.test.tsx

e2e/tests/
└── classroom.spec.ts                    # TC-006, TC-007
```

## API Contract Mapping (`overall-design.md` §3.2)

Request/response theo API contract v1.1.1 (xem mục "Đồng bộ API contract v1.1.1" bên dưới); code T-016/T-017 đã sửa theo contract ngày 01/12/2026. Frontend dùng API client chung của AUTH, giữ pagination cho API-05/12 và ghép route `/teacher/classes`, `/student/classes` cùng trang chi tiết `/:classId`. Playwright TC-006/TC-007 dùng backend và PostgreSQL thật; xem [hướng dẫn E2E](../../e2e/README.md).

**Đối chiếu T-013 (06/12/2026).** `gv-lop` và `hs-lop` dùng lưới thẻ lớp, với hộp thoại tạo lớp và nhập mã. `gv-lop-chi-tiet` có tóm tắt mã, học sinh và buổi tới, cùng ba mục Học sinh, Buổi học, Bài đã giao. Từ lớp đang hoạt động, Giao bài mở form F04 với lớp được chọn sẵn. `hs-lich` dùng `/student/schedule`, nhóm các buổi từ API-15 theo ngày.

Hộp thoại tham gia dùng một ô nhập hỗ trợ dán mã và giữ bước xác nhận tên lớp/giáo viên. API-05 và API-12 chưa có các số liệu tổng hợp trên thẻ lớp, email và số lượt nộp trong danh sách học sinh. Lịch học dùng dữ liệu sắp tới từ API-15; hợp đồng F02 chưa có lịch đã qua cho Student hoặc thao tác sửa/xóa buổi học.

- `API-04` `POST /api/v1/classes` (T) — tạo lớp + `join_code`
- `API-05` `GET /api/v1/classes` (T/S) — Teacher xem lớp mình sở hữu; Student xem lớp đang `enrolled` (`removed_at IS NULL`)
- `API-06` `GET /api/v1/classes/{classId}` (T/S) — chi tiết lớp (kiểm tra ownership hoặc enrollment)
- `API-07` `PATCH /api/v1/classes/{classId}` (T) — sửa tên, mô tả, targetBand
- `API-08` `POST /api/v1/classes/{classId}/archive` (T) — chặn `409` nếu còn Attempt mở hoặc Assignment chưa qua deadline
- `API-09` `POST /api/v1/classes/{classId}/join-code` (T) — tạo lại mã 6 ký tự
- `API-10` `POST /api/v1/classes/join-preview` (S) — xem trước tên lớp + tên giáo viên
- `API-11` `POST /api/v1/classes/join` (S) — ghi danh (hoặc khôi phục `removed_at = NULL`)
- `API-12` `GET /api/v1/classes/{classId}/students` (T) — danh sách học sinh active trong lớp
- `API-13` `DELETE /api/v1/classes/{classId}/students/{studentId}` (T) — xóa mềm (`removed_at = now()`), chặn `409` nếu còn Attempt mở
- `API-14` `POST /api/v1/classes/{classId}/sessions` (T) — tạo buổi học (`ends_at > starts_at`, valid URL)
- `API-15` `GET /api/v1/class-sessions/upcoming` (S) — lịch buổi học sắp tới của mọi lớp đã tham gia

## Đồng bộ API contract v1.1.1 (01/12/2026)

Nguồn: [03-api-contract-v1.1.md](<../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và OpenAPI YAML cùng thư mục.

- `ClassInput = { name (1–255), description, targetBand (0–9, bước 0.5) }` bắt buộc cả ba; `ClassPatch` các field tùy chọn, không nhận null.
- DTO: `StudentClass = { id, teacherId, name, description, targetBand, archivedAt }`; `TeacherClass` thêm `joinCode`; API-06 cho Teacher owner trả `TeacherClassDetail` thêm `sessions` (US-CLS-05 AC1).
- API-04/09/14 bắt buộc header `Idempotency-Key` (lưu ở bảng `idempotency_keys`): cùng key cùng payload trả lại response cũ; khác payload → `409 IDEMPOTENCY_CONFLICT`.
- API-07 lớp đã lưu trữ → `409 CLASS_ARCHIVED`. API-08 → `204` (lặp lại vẫn `204`), còn việc đang mở → `409 CLASS_BUSY`.
- API-09 → `200 { joinCode }`, ghi `audit_logs`. API-10/11 body `{ code }`; API-10 → `{ className, teacherName }`; API-11 → `200 { class: StudentClass, enrollmentId, alreadyJoined }`.
- API-12 → `{ studentId, fullName, joinedAt }` (không có email). API-13 → `204` (đã xóa vẫn `204`), còn Attempt chưa đóng → `409 ACTIVE_ATTEMPT_EXISTS`, ghi `audit_logs`.
- API-14 `SessionInput = { startsAt, endsAt, meetingUrl }` (không có title), lỗi `422 INVALID_SESSION_TIME` / `INVALID_MEETING_URL`; trả `SessionView = { id, classId, className, startsAt, endsAt, meetingUrl }`.
- API-15: buổi chưa kết thúc (`endsAt > now`), sort `startsAt` rồi `id`, có `pagination`.
- Router lớp học mount tại `/api/v1/classes`; `Cache-Control: no-store` cho mọi API. Chưa triển khai: `429 RATE_LIMITED`.
