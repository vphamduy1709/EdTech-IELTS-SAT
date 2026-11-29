# Implementation Plan: Assignments & Deadlines (F04)

**Branch**: `004-assignment` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/004-assignment/spec.md`, `docs/architecture/overall-design.md` (§3.2), `docs/architecture/database-design.md` (§7)

## Summary

Triển khai module Giao bài (`T-020` backend, `T-021` frontend): thêm model `Assignment` (và khung bảng `Attempt` tối thiểu để tính 5 trạng thái/danh sách nộp), cài đặt 4 endpoint `API-24..27`, và xây dựng màn hình giao bài + danh sách nộp (Teacher) và danh sách bài 5 trạng thái (Student).

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22, React 19 + Vite 6
- **Primary Dependencies**: Express 4, Prisma 6, `zod` (Backend); React, React Hook Form + Zod (Frontend)
- **Storage**: PostgreSQL via Prisma (`assignments`, cùng schema tối thiểu cho `attempts`)
- **Testing**: Vitest (`TC-012`, `TC-014`), Playwright (`TC-013`)
- **Constraints**: Tính 5 trạng thái Student từ `now()`, `opens_at`, `due_at` và `attempts` (không lưu cứng vào DB); khóa `exams.locked_at` trong cùng transaction khi tạo `assignments`.

## Constitution Check

- [x] Thuộc `backend/src/modules/assignment/` và `frontend/src/features/assignment/` (hoặc `classroom/`/`dashboard/`).
- [x] Tuân thủ API registry `API-24..27`.
- [x] Dùng DB `now()` làm nguồn thời gian duy nhất cho kiểm tra `[opens_at, due_at]`.

## Project Structure

```text
backend/
├── prisma/schema.prisma                 # Thêm Assignment (và Attempt stub cho truy vấn trạng thái)
└── src/modules/assignment/
    ├── assignment.routes.ts             # API-24..27
    ├── assignment.controller.ts
    ├── assignment.service.ts            # Create + lock exam, compute 5 statuses, list submissions
    ├── assignment.schema.ts
    └── __tests__/
        └── assignment.test.ts           # TC-012, TC-014 + phân quyền

frontend/src/features/classroom/         # Hoặc frontend/src/features/assignment/
├── assignment.api.ts
├── AssignExamModal.tsx                  # Form giao đề đã publish cho lớp (opens_at, due_at, duration)
├── AssignmentSubmissionsPage.tsx        # Bảng ai đã nộp / chưa nộp / thời điểm / điểm
├── StudentAssignmentsPage.tsx           # Danh sách bài với 5 badge trạng thái
└── __tests__/
    └── assignment.test.tsx

e2e/tests/
└── assignment.spec.ts                   # TC-013
```

## API Contract Mapping (`overall-design.md` §3.2)

- `API-24` `POST /api/v1/assignments` (T) — kiểm tra lớp thuộc Teacher, đề `published` và có `band_scale` (nếu Reading), `dueAt > opensAt`, `durationMinutes > 0`, khóa đề trong transaction
- `API-25` `GET /api/v1/assignments` (T/S) — Teacher xem bài đã giao ở các lớp mình; Student xem bài của các lớp đang `enrolled` kèm `computedStatus` (5 trạng thái)
- `API-26` `GET /api/v1/assignments/{assignmentId}` (T/S) — chi tiết bài giao kèm trạng thái cổng `[opens_at, due_at]`
- `API-27` `GET /api/v1/assignments/{assignmentId}/submissions` (T) — danh sách học sinh active trong lớp kèm thông tin nộp bài
