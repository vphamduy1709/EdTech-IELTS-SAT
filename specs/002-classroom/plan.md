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

Bản request/response JSON 0.2.0 tại [contracts/api.md](contracts/api.md) đã đồng bộ backend T-016 `9d5836c`, gồm DTO, cookie `sid`, phân trang và lỗi thực tế. Khoảng thiếu so với baseline được ghi riêng để review. Frontend dùng API client chung của AUTH, giữ pagination cho API-05/12 và ghép route `/teacher/classes`, `/student/classes` cùng trang chi tiết `/:classId`. Playwright TC-006/TC-007 dùng backend và PostgreSQL thật; xem [hướng dẫn E2E](../../e2e/README.md).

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
