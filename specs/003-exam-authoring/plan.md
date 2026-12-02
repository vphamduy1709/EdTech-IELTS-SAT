# Implementation Plan: Exam Authoring — Reading & Writing Task 2 (F03)

**Branch**: `003-exam-authoring` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/003-exam-authoring/spec.md`, `docs/architecture/overall-design.md` (§2.2, §3.2), `docs/architecture/database-design.md` (§6)

## Summary

Triển khai module Soạn đề (`T-018` backend, `T-019` frontend): thêm 6 bảng Content vào Prisma (`exams`, `exam_sections`, `question_groups`, `questions`, `question_keys`, `band_scales`), seed `band_scales` Academic mặc định, cài đặt 6 endpoint `API-18..23`, và xây dựng form soạn đề Reading/Writing đổi theo dạng câu + cảnh báo xuất bản.

## Technical Context

- **Language/Version**: TypeScript 5.8+, Node.js 22, React 19 + Vite 6
- **Primary Dependencies**: Express 4, Prisma 6, `zod` (Backend); React, React Hook Form/state editor (Frontend)
- **Storage**: PostgreSQL via Prisma (cây 4 tầng `exams -> exam_sections -> question_groups -> questions -> question_keys`, JSONB cho `content` và `answer`)
- **Testing**: Vitest (`TC-009`, `TC-010`, `TC-011`), Playwright (`TC-008`)
- **Constraints**: Validate lỏng khi `saveDraft`, validate chặt khi `publishExam`; tự đánh số `questions.number` trong transaction; từ chối sửa nội dung khi `locked_at IS NOT NULL`.

## Constitution Check

- [x] Thuộc `backend/src/modules/exam/` và `frontend/src/features/exam/`.
- [x] Đáp án tách riêng ở `question_keys` (`NFR-SEC-02`).
- [x] Tuân thủ API registry `API-18..23`.

## Project Structure

```text
backend/
├── prisma/
│   ├── schema.prisma              # Exam, ExamSection, QuestionGroup, Question, QuestionKey, BandScale
│   └── seed.ts                    # Bổ sung seed band_scales mặc định (Academic 40 câu + bảng mẫu khác)
└── src/modules/exam/
    ├── exam.routes.ts             # API-18..23
    ├── exam.controller.ts
    ├── exam.service.ts            # Save draft, renumber questions, validate & publish, lock check
    ├── exam.schema.ts             # Zod draft schema (lỏng) & publish schema (chặt theo từng type)
    └── __tests__/
        └── exam.test.ts           # TC-009, TC-010, TC-011

frontend/src/features/exam/
├── exam.api.ts
├── ExamListPage.tsx               # Danh sách đề Nháp / Đã xuất bản / Đã khóa
├── ReadingExamEditor.tsx          # 1-3 passages, nhóm câu, đổi thứ tự, form động 3 dạng câu
├── WritingExamEditor.tsx          # Đề bài + minWords (mặc định 250)
├── QuestionTypeEditor.tsx         # Form cho mcq_single / tfng / gap_fill + xác nhận đổi dạng
└── __tests__/
    └── exam.test.tsx

e2e/tests/
└── exam-authoring.spec.ts         # TC-008 + 2 kịch bản UC-04
```

## API Contract Mapping (`overall-design.md` §3.2)

- `API-18` `POST /api/v1/exams` (T) — tạo đề Nháp (`reading` hoặc `writing`)
- `API-19` `GET /api/v1/exams` (T) — danh sách đề của Teacher hiện tại
- `API-20` `GET /api/v1/exams/{examId}` (T) — chi tiết đề kèm đáp án (chỉ owner)
- `API-21` `PUT /api/v1/exams/{examId}/draft` (T) — lưu toàn bộ cấu trúc nháp, đánh lại số câu `1..N`, chặn `409` nếu đã khóa
- `API-22` `POST /api/v1/exams/{examId}/publish` (T) — kiểm tra chặt tất cả câu/trường/đáp án; `422` kèm JSON Pointer nếu thiếu; set `status='published'`
- `API-23` `PATCH /api/v1/exams/{examId}/title` (T) — sửa tiêu đề (dùng được cả khi đề đã khóa)

## Đồng bộ API contract v1.1.1 (01/12/2026)

Nguồn: [03-api-contract-v1.1.md](<../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và OpenAPI YAML cùng thư mục.

- Dạng câu trên wire: `MULTIPLE_CHOICE` → `mcq_single`, `TRUE_FALSE_NOT_GIVEN` (biến thể `TFNG`/`YNNG`) → `tfng`, `GAP_FILL` → `gap_fill`, `MATCHING_HEADINGS` → `matching_heading` (SHOULD). Lựa chọn/heading có UUID ổn định lưu cùng nhãn hiển thị (contract §7.1).
- Field wire camelCase: `minWords` (mặc định 250), `wordLimit`, `acceptedAnswers`, `correctOptionId`, `correctValue`; DTO đề dùng `examId`, `contentLocked`.
- API-18 bắt buộc `Idempotency-Key`. API-21 thay toàn bộ cây nháp, UUID node mới do client sinh; đề đã giao → `409 EXAM_LOCKED`; nháp sai cấu trúc → `422 INVALID_DRAFT`.
- API-22 thiếu trường/đáp án → `422 EXAM_INVALID`, `details[].path` trỏ tới câu lỗi. API-23 chỉ sửa tiêu đề, được phép khi đề đã khóa.
