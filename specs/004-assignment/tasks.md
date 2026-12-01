---
description: "Task list for F04 Assignments & Deadlines"
---

# Tasks: Assignments & Deadlines (F04)

**Input**: `specs/004-assignment/spec.md`, `specs/004-assignment/plan.md`
**Sprint Mapping**: `T-020` (Quang), `T-021` (Quân), `T-024` (Vũ)

## Phase 1: Schema & Validation (`T-020`)

- [ ] T001 Thêm model `Assignment` vào `backend/prisma/schema.prisma` và chạy `prisma migrate dev`; đọc `attempts` qua port của AttemptManagement (API contract v1.1 §7.4; thứ tự tạo bảng với T-027 do Tech Lead chốt)
- [ ] T002 [P] Viết Zod validation schema cho `createAssignment` theo `AssignmentInput` (`deadline > opensAt`, `durationMinutes > 0`; `deadline` lưu vào `assignments.due_at`) trong `backend/src/modules/assignment/assignment.schema.ts`

## Phase 2: Backend Assignment APIs (`T-020` — Quang)

- [ ] T003 [US1] Implement `createAssignment` (`API-24`): kiểm tra ownership lớp & đề, đề phải `published`, Reading phải có `band_scale` khớp số câu, set `exams.locked_at = now()` trong transaction
- [ ] T004 [US2] Implement `listAssignments` và `getAssignment` (`API-25..26`): tính động 5 trạng thái (`Chưa mở`, `Đang mở`, `Đã nộp`, `Đã chấm`, `Quá hạn`) cho Student theo `now()`
- [ ] T005 [US3] Implement `listSubmissions` (`API-27`): trả danh sách tất cả học sinh active trong lớp kèm `submittedAt`, `band` và ai chưa nộp
- [ ] T006 [P] Viết Vitest unit & integration tests trong `backend/src/modules/assignment/__tests__/assignment.test.ts` (bao phủ `TC-012`, `TC-014`, chặn giao đề Nháp, phân quyền lớp)

## Phase 3: Frontend Assignment UI (`T-021` — Quân)

- [ ] T007 Tạo `assignment.api.ts` và `AssignExamModal.tsx` (chỉ liệt kê đề đã xuất bản, validate ngày mở/deadline/thời lượng)
- [ ] T008 [US2] Xây dựng `StudentAssignmentsPage.tsx` hiển thị 5 badge trạng thái và khóa nút Bắt đầu khi ngoài `[opens_at, due_at]`
- [ ] T009 [US3] Xây dựng `AssignmentSubmissionsPage.tsx` cho Teacher xem ai đã nộp/chưa nộp
- [ ] T010 [P] Viết Playwright E2E test cho `TC-013` (5 trạng thái hiển thị) trong `e2e/tests/assignment.spec.ts`
