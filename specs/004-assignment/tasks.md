---
description: "Task list for F04 Assignments & Deadlines"
---

# Tasks: Assignments & Deadlines (F04)

**Input**: `specs/004-assignment/spec.md`, `specs/004-assignment/plan.md`
**Sprint Mapping**: `T-020` (Quang), `T-021` (Quân), `T-024` (Vũ)

## Phase 1: Schema & Validation (`T-020`)

- [x] T001 Thêm model `Assignment` vào `backend/prisma/schema.prisma` và migration tạo bảng, đã áp dụng trên DB kiểm thử local; đọc trạng thái lượt làm qua port của AttemptManagement (API contract v1.1 §7.4)
- [x] T002 [P] Viết Zod validation schema cho `createAssignment` theo `AssignmentInput` (`deadline > opensAt`, `durationMinutes > 0`; `deadline` lưu vào `assignments.due_at`) trong `backend/src/modules/assignment/assignment.schema.ts`

## Phase 2: Backend Assignment APIs (`T-020` — Quang)

- [x] T003 [US1] Implement `createAssignment` (`API-24`): kiểm tra ownership lớp & đề, đề phải `published`, Reading phải có `band_scale` khớp số câu, set `exams.locked_at = now()` trong transaction
- [x] T004 [US2] Implement `listAssignments` và `getAssignment` (`API-25..26`): tính động 5 trạng thái (`Chưa mở`, `Đang mở`, `Đã nộp`, `Đã chấm`, `Quá hạn`) cho Student theo `now()`
- [x] T005 [US3] Implement `listSubmissions` (`API-27`): trả học sinh đang ghi danh và học sinh đã nộp rồi bị xóa, kèm `submittedAt`, `band` và trạng thái nộp
- [x] T006 [P] Viết Vitest unit & integration tests trong `backend/src/modules/assignment/__tests__/assignment.test.ts` (phạm vi backend T-020 của `TC-012`, `TC-014`, chặn giao đề Nháp, phân quyền lớp)

TC-012 kiểm tra cổng theo giờ DB trên API-26, phần tạo Attempt qua API-28 thuộc T-027. TC-014 kiểm thử dữ liệu lượt làm và điểm qua port giả cho tới khi có adapter thật. Xem [ghi chú tích hợp](plan.md#tích-hợp-backend-t-020).

Kiểm tra local ngày 04/12/2026: migration trên DB riêng, lint và build đạt. Vitest qua 104/104 test, gồm 10 test T-020. Coverage dòng module `assignment` đạt 99,24%. Registry truy vết TC-012 và TC-014 đã cập nhật.

## Phase 3: Frontend Assignment UI (`T-021` — Quân)

- [x] T007 Tạo `assignment.api.ts` và `AssignExamForm.tsx` (chỉ liệt kê đề đã xuất bản, validate ngày mở/deadline/thời lượng)
- [x] T008 [US2] Xây dựng `StudentAssignmentsPage.tsx` hiển thị 5 badge trạng thái và khóa nút Bắt đầu khi ngoài `[opens_at, due_at]`
- [x] T009 [US3] Xây dựng `AssignmentSubmissionsPage.tsx` cho Teacher xem ai đã nộp/chưa nộp
- [x] T010 [P] Viết Playwright E2E test cho `TC-013` (5 trạng thái hiển thị) trong `e2e/tests/assignment.spec.ts`

Kiểm tra local ngày 04/12/2026: frontend lint/build đạt, Vitest qua 64/64 test và coverage dòng module `assignment` đạt 92,2%. Playwright qua 15 lượt trên Chromium, Firefox và Edge ở 1280×720. Hai kịch bản giao bài chạy lại sau khi bổ sung tự làm mới trạng thái, đạt 6/6 lượt. TC-013 đã đăng ký truy vết.

Luồng giao bài và cổng thời gian dùng API/PostgreSQL thật. TC-013 bổ sung dữ liệu Đã nộp/Đã chấm từ phía kiểm thử cho tới khi có T-027 và module chấm điểm. Chi tiết đối chiếu wireframe T-013 nằm trong [plan.md](plan.md#tích-hợp-frontend-t-021).
