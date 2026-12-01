---
description: "Task list for F02 Class Management & Schedules"
---

# Tasks: Class Management & Schedules (F02)

**Input**: `specs/002-classroom/spec.md`, `specs/002-classroom/plan.md`
**Sprint Mapping**: `T-016` (Vũ), `T-017` (Quân), `T-024` (Vũ)

## Phase 1: Schema & Utilities (`T-016`)

- [x] T001 Thêm 3 model `Class`, `Enrollment`, `ClassSession` vào `backend/prisma/schema.prisma` và chạy `prisma migrate dev`
- [x] T002 [P] Viết helper `generateJoinCode()` (6 ký tự chữ hoa, bỏ `0/O/1/I/L`) trong `backend/src/modules/classroom/joinCode.ts`
- [x] T003 [P] Viết Zod validation schemas (targetBand, valid `http/https` meetingUrl, `endsAt > startsAt`) trong `backend/src/modules/classroom/classroom.schema.ts`

## Phase 2: Backend APIs (`T-016` — Vũ)

- [x] T004 [US1] Implement `createClass`, `listClasses`, `getClass`, `updateClass`, `archiveClass`, `regenerateJoinCode` (`API-04..09`) kèm ownership check `owner_id === req.user.id`
- [x] T005 [US2] Implement `previewJoin` và `joinClass` (`API-10..11`) cho `Student` (xử lý mã sai, lớp archived, đã tham gia, tham gia lại sau khi bị xóa)
- [x] T006 [US3] Implement `listStudents` và `removeStudent` (`API-12..13`) với xóa mềm `removed_at` (chặn xóa nếu còn Attempt `in_progress`)
- [x] T007 [US4] Implement `createSession` và `listUpcomingSessions` (`API-14..15`)
- [x] T008 [P] Viết Vitest unit & integration tests trong `backend/src/modules/classroom/__tests__/classroom.test.ts` (bao phủ `TC-005`, sinh mã 6 ký tự, phân quyền `403`/`404`)

## Phase 3: Frontend Screens (`T-017` — Quân)

- [x] T009 [US1] Tạo `frontend/src/features/classroom/classroom.api.ts` nối `API-04..15`
- [x] T010 [US1][US3] Xây dựng `TeacherClassesPage.tsx`: danh sách lớp, tạo/sửa/archive lớp, tạo lại mã 6 ký tự, quản lý danh sách học sinh (xác nhận trước khi xóa), tạo buổi học kèm link Meet/Zoom
- [x] T011 [US2][US4] Xây dựng `StudentClassesPage.tsx` và `UpcomingSessionsList.tsx`: nhập mã 6 ký tự → xác nhận tên lớp & giáo viên → vào nhiều lớp; xem lịch buổi học sắp tới và bấm mở link phòng học
- [x] T012 [P] Viết Playwright E2E test cho `TC-006` và `TC-007` trong `e2e/tests/classroom.spec.ts`

### Tiến độ T-017 ngày 30/11–01/12/2026

- T009–T012 đã triển khai và kiểm chứng local: API-04..15, Teacher/Student routes trong AUTH, form/lịch và Playwright TC-006/TC-007 dùng API + PostgreSQL thật.
- (Cập nhật 01/12/2026) Snapshot 0.2.0 đã được thay bằng API contract v1.1.1; code T-016/T-017 sửa theo contract trên nhánh `fix/sprint1-contract-alignment`. API client AUTH dùng lại, giữ pagination; frontend kiểm tra band, title nullable và lỗi theo field.
- Frontend lint/build và 51 test qua; backend lint/build/Prisma và 42 test qua; TC-006/TC-007 + smoke qua9/9 lượt trên Chromium/Firefox/Edge1280×720. Registry đã ghi implemented cho hai TC mới.
- Checkbox phản ánh phần code/test local, chưa phải toàn bộ T-017 được nghiệm thu. Còn peer review/CI/staging, đối chiếu wireframe T-013 và review các khoảng thiếu backend; chưa tự cập nhật Accepted hoặc Google Sheet.

Chi tiết file, kết quả và các điểm cần review: [nhật ký T-017](../../docs/planning/t-017-updates.md).
