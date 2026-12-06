# Implementation Plan: Assignments & Deadlines (F04)

**Branch**: `004-assignment` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/004-assignment/spec.md`, `docs/architecture/overall-design.md` (§3.2), `docs/architecture/database-design.md` (§7)

## Summary

Triển khai module Giao bài (`T-020` backend, `T-021` frontend): thêm model `Assignment`; trạng thái nộp đọc qua port của AttemptManagement (bảng `attempts` thuộc AttemptManagement, API contract v1.1 §7.4), cài đặt 4 endpoint `API-24..27`, và xây dựng màn hình giao bài + danh sách nộp (Teacher) và danh sách bài 5 trạng thái (Student).

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22, React 19 + Vite 6
- **Primary Dependencies**: Express 4, Prisma 6, `zod` (Backend); React, React Hook Form + Zod (Frontend)
- **Storage**: PostgreSQL via Prisma (`assignments`); đọc trạng thái lượt làm qua port của AttemptManagement
- **Testing**: Vitest (`TC-012`, `TC-014`), Playwright (`TC-013`)
- **Constraints**: Tính 5 trạng thái Student từ `now()`, `opens_at`, `due_at` và `attempts` (không lưu cứng vào DB); khóa `exams.locked_at` trong cùng transaction khi tạo `assignments`.

## Constitution Check

- [x] Thuộc `backend/src/modules/assignment/` và `frontend/src/features/assignment/` (hoặc `classroom/`/`dashboard/`).
- [x] Tuân thủ API registry `API-24..27`.
- [x] Dùng DB `now()` làm nguồn thời gian duy nhất cho kiểm tra `[opens_at, due_at]`.

## Project Structure

```text
backend/
├── prisma/schema.prisma                 # Thêm Assignment
└── src/modules/assignment/
    ├── assignment.routes.ts             # API-24..27
    ├── assignment.controller.ts
    ├── assignment.service.ts            # Create + lock exam, compute 5 statuses, list submissions
    ├── assignment.schema.ts
    └── __tests__/
        └── assignment.test.ts           # TC-012, TC-014 + phân quyền

frontend/src/features/assignment/
├── assignment.api.ts
├── AssignExamForm.tsx                   # Trang giao đề đã xuất bản cho lớp, có tóm tắt
├── TeacherAssignmentsPage.tsx            # Lọc theo lớp và mở danh sách nộp
├── AssignmentSubmissionsPage.tsx        # Bảng ai đã nộp / chưa nộp / thời điểm / điểm
├── StudentAssignmentsPage.tsx           # Danh sách bài với 5 badge trạng thái
└── __tests__/
    ├── assignment.test.ts
    └── assignment-pages.test.tsx

e2e/tests/
└── assignment.spec.ts                   # TC-013
```

## API Contract Mapping (`overall-design.md` §3.2)

- `API-24` `POST /api/v1/assignments` (T) — kiểm tra lớp thuộc Teacher, đề `published` và có `band_scale` (nếu Reading), `dueAt > opensAt`, `durationMinutes > 0`, khóa đề trong transaction
- `API-25` `GET /api/v1/assignments` (T/S) — Teacher xem bài đã giao ở các lớp mình; Student xem bài của các lớp đang `enrolled` kèm `computedStatus` (5 trạng thái)
- `API-26` `GET /api/v1/assignments/{assignmentId}` (T/S) — chi tiết bài giao kèm trạng thái cổng `[opens_at, due_at]`
- `API-27` `GET /api/v1/assignments/{assignmentId}/submissions` (T) — danh sách học sinh active trong lớp kèm thông tin nộp bài

## Đồng bộ API contract v1.1.1 (01/12/2026)

Nguồn: [03-api-contract-v1.1.md](<../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và OpenAPI YAML cùng thư mục.

- `AssignmentInput = { classId, examId, opensAt, deadline, durationMinutes }`; `deadline` lưu `assignments.due_at`. API-24 bắt buộc `Idempotency-Key`.
- Lỗi API-24: `409 CLASS_ARCHIVED` / `EXAM_NOT_PUBLISHED` / `IDEMPOTENCY_CONFLICT`, `422 INVALID_ASSIGNMENT_WINDOW`, `503 READING_CONFIG_UNAVAILABLE` khi thiếu bảng quy đổi đúng số câu.
- `StudentAssignment.status`: `NOT_OPEN` (Chưa mở), `OPEN` (Đang mở, gồm cả lúc đang trong 30 giây ân hạn), `SUBMITTED` (Đã nộp), `GRADED` (Đã chấm), `OVERDUE` (Quá hạn); kèm `attemptId`, `canStartOrResume`, `serverNow`.
- `SubmissionRow = { studentId, fullName, attemptId, status: NOT_SUBMITTED | SUBMITTED, submittedAt, band, gradeStatus }`; danh sách gồm học sinh đang ghi danh và học sinh đã nộp rồi bị xóa khỏi lớp.
- Không có API gia hạn/hủy bài đã giao (đã chốt theo contract).

## Tích hợp backend T-020

- API-24 kiểm tra quyền sở hữu lớp và đề cả khi replay `Idempotency-Key`. Trong cùng transaction, khóa lớp và đề, kiểm tra trạng thái, chọn bảng band Reading đúng số câu qua GradingManagement, khóa nội dung đề và lưu bài giao. Điểm nối lưu trữ lớp dùng cùng khóa lớp và từ chối khi còn bài giao chưa hết hạn.
- API-25/26 tính trạng thái và `canStartOrResume` từ đồng hồ PostgreSQL. `isAssignmentStartOpen` kiểm tra hai biên giờ mở và hạn nộp, dùng lại được khi T-027 triển khai API-28. Lớp lưu trữ chỉ hiện lịch sử đã nộp cho học sinh còn ghi danh.
- API-27 lấy roster qua ClassManagement, gồm học sinh đang ghi danh và học sinh đã nộp rồi bị xóa khỏi lớp. Dữ liệu Attempts/điểm đến từ `AssignmentAttemptPort`; adapter rỗng dùng trong Sprint 1 cho tới khi T-027 và phần chấm điểm có dữ liệu thật.
- Test TC-012 kiểm tra giao bài, khóa đề và cổng thời gian qua API-26. Test TC-014 kiểm tra API-27 với dữ liệu lượt làm và điểm qua port giả. T-027 thực hiện tạo/resume Attempt qua API-28, và T-021 kiểm thử giao diện TC-013.

## Tích hợp frontend T-021

- Giáo viên mở `/teacher/assignments` từ thanh điều hướng hoặc một lớp cụ thể. Form lấy các lớp đang hoạt động từ API-05 và đề đã xuất bản từ API-19, gửi API-24. Khi mất phản hồi, form giữ dữ liệu và `Idempotency-Key` để gửi lại cùng yêu cầu.
- Trang danh sách gọi API-25. Teacher mở `/teacher/assignments/:assignmentId/submissions` để tải chi tiết và bảng nộp bằng API-26/27. Student mở `/student/assignments` để xem năm trạng thái và tải lại ở mốc đổi trạng thái dựa vào giờ server.
- Nút Bắt đầu và Tiếp tục phụ thuộc `canStartOrResume`. Mở chi tiết Student gọi lại API-26 để đọc trạng thái hiện tại. T-027 và tích hợp phòng thi cung cấp luồng tạo hoặc tiếp tục Attempt thực sự.
- **Đối chiếu T-013 (06/12/2026):** Màn `gv-giao-bai` là trang riêng trong khung Inset với form và cột Tóm tắt. Nút Giao bài trong chi tiết lớp chọn sẵn lớp. Tóm tắt lấy số học sinh từ API-12, số câu từ API-20 và mốc giờ từ form. Ngày và giờ dùng hai ô gốc của trình duyệt cho từng mốc. `gv-bai-giao`, `gv-nop-bai` và `hs-bai` dùng bảng. Bộ lọc và số liệu đã nộp/chưa nộp áp dụng trên trang dữ liệu đang xem. Số lượt nộp/chờ chấm trên bảng tổng hợp bài đã giao và thao tác sửa thời gian chưa nằm trong hợp đồng F04.
