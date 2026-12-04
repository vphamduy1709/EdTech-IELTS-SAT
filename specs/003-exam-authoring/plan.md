# Implementation Plan: Exam Authoring — Reading & Writing Task 2 (F03)

**Branch**: `003-exam-authoring` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/003-exam-authoring/spec.md`, `docs/architecture/overall-design.md` (§2.2, §3.2), `docs/architecture/database-design.md` (§6)

## Summary

Triển khai module Soạn đề (`T-018` backend, `T-019` frontend): thêm 6 bảng Content vào Prisma (`exams`, `exam_sections`, `question_groups`, `questions`, `question_keys`, `band_scales`), seed `band_scales` Academic 40 câu, cài đặt 6 endpoint `API-18..23`, và xây dựng form soạn đề Reading/Writing đổi theo dạng câu + cảnh báo xuất bản.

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
│   ├── band-scales.ts             # Dữ liệu band_scales Academic 40 câu
│   └── seed.ts                    # Seed org mặc định và band_scales
└── src/modules/exam/
    ├── exam.routes.ts             # API-18..23
    ├── exam.controller.ts
    ├── exam.service.ts            # 6 use case API-18..23
    ├── exam.schema.ts             # Zod schema Nháp (lỏng)
    ├── exam.draft.ts              # Kiểm tra quan hệ trong cây, đánh số câu
    ├── exam.publish.ts            # Kiểm tra chặt khi xuất bản
    ├── exam.mapper.ts             # Wire DTO <-> JSONB ERD
    ├── exam.policy.ts             # Ownership, khóa dòng exams
    └── __tests__/
        ├── exam.test.ts           # API: TC-009, TC-010, TC-011
        ├── exam.unit.test.ts      # Hàm thuần TC-010, TC-011; bảng band
        └── exam.db.test.ts        # Chạy song song, ràng buộc DB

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

## Quyết định khi triển khai T-018 (02/12/2026)

- **Band scale:** T-018 chỉ tạo và seed bảng `band_scales` (Academic 40 câu; mức 0–9 là band ước tính, 1→1.0, 2→1.5, 3→2.0, 4→2.5). Bảng thuộc GradingManagement (contract §7.4); module exam không đọc và để `band_scale_id` NULL. T-020 tra theo số câu qua Grading port.
- **Mã lỗi API-21:** sai JSON schema → `VALIDATION_ERROR`; sai quan hệ trong cây (ID trùng hoặc thuộc đề khác, sai skill, đáp án không thuộc lựa chọn hoặc biến thể) → `INVALID_DRAFT`; `MATCHING_HEADINGS` hoặc `headingOptions` khác rỗng → `QUESTION_TYPE_DISABLED`.
- **Lưu đề đã xuất bản nhưng chưa giao:** đề về `DRAFT`, xóa `published_at` (contract API-21).
- **Câu Điền từ khi xuất bản:** đúng một chỗ trống, là `___` trong `content` hoặc `{{q:<questionId>}}` trong `sharedContent` cùng nhóm; mỗi đáp án không rỗng và không vượt `wordLimit`.
- **Nháp trắc nghiệm:** `options` là `null` hoặc 2–6 phần tử (contract `MultipleChoiceDraft`); T-019 khởi tạo 2 ô trống, text được rỗng.
- **Khóa đề:** module exam chặn sửa khi `locked_at` có giá trị; T-020 set `locked_at` và cần khóa dòng `exams` (`FOR UPDATE`) trong cùng transaction.

## Quyết định khi triển khai T-019 (04/12/2026)

- **Giao diện:** theo wireframe đã chốt `docs/design/design-1/app/wireframe.html` (màn `gv-de`, `gv-soan-reading`, `gv-soan-writing`), dùng token màu trong `frontend/src/styles/tokens.css`. Các chỗ wireframe cần dữ liệu ngoài contract được điều chỉnh theo `docs/design/README.md` mục "Điều chỉnh để khớp API contract" (CR-09).
- **Xuất bản:** API-22 kiểm tra bản đã lưu trên server, nên nút Xuất bản lưu nháp (API-21) trước nếu còn thay đổi chưa lưu. Lỗi `422 EXAM_INVALID` được đổi `details[].path` thành câu lỗi: tô đỏ, hiện banner và cuộn tới câu lỗi đầu tiên.
- **Lưu đề đã xuất bản chưa giao:** hỏi xác nhận trước vì server đưa đề về `DRAFT`.
- **Đổi biến thể TFNG ↔ YNNG:** tự đổi đáp án tương ứng (`TRUE`↔`YES`, `FALSE`↔`NO`, giữ `NOT_GIVEN`) để không bị `INVALID_DRAFT`; không hỏi xác nhận. Đổi *dạng câu* đã có dữ liệu thì hỏi xác nhận (BR-EXM-03).
- **Chỗ trống Điền từ:** giao diện soạn bằng `___` trong câu; `sharedContent` có sẵn trong đề được giữ nguyên khi lưu.
- **Đề đã giao (`contentLocked`):** mọi ô nội dung chỉ đọc, chỉ sửa tiêu đề (API-23). Trạng thái này được kiểm chứng bằng component test; E2E chờ T-020 tạo Assignment.
- **Hook dùng chung:** `useIdempotencyKey` và `useResource` chuyển từ `features/classroom/` sang `frontend/src/lib/` (constitution mục II).

