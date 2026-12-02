---
description: "Task list for F03 Exam Authoring"
---

# Tasks: Exam Authoring — Reading & Writing Task 2 (F03)

**Input**: `specs/003-exam-authoring/spec.md`, `specs/003-exam-authoring/plan.md`
**Sprint Mapping**: `T-018` (Quang), `T-019` (Quân), `T-024` (Vũ)

## Phase 1: Schema & Validation (`T-018`)

- [x] T001 Thêm 6 model (`Exam`, `ExamSection`, `QuestionGroup`, `Question`, `QuestionKey`, `BandScale`) vào `backend/prisma/schema.prisma` và chạy `prisma migrate dev`
- [x] T002 Cập nhật `backend/prisma/seed.ts` tạo `band_scales` IELTS Academic Reading 40 câu theo số liệu nhóm cung cấp (không tự chế bảng cho đề ít câu hơn, contract §7.1, ASM-12)
- [x] T003 [P] Viết Zod validation schemas cho chế độ Nháp (lỏng) và Xuất bản (chặt cho `mcq_single`, `tfng`, `gap_fill`, `essay`) trong `backend/src/modules/exam/exam.schema.ts`

## Phase 2: Backend Exam APIs (`T-018` — Quang)

- [x] T004 [US1][US2] Implement `createExam`, `listExams`, `getExam` (`API-18..20`) kèm kiểm tra `owner_id === req.user.id` và mặc định `min_words = 250` cho Writing
- [x] T005 [US1][US3] Implement `saveDraft` (`API-21`): lưu cây section/group/question/key trong 1 transaction, tự đánh số câu `number` liên tục toàn đề, trả `409` nếu `locked_at != null`
- [x] T006 [US3] Implement `publishExam` (`API-22`) và `updateTitle` (`API-23`): trả `422` chi tiết từng câu thiếu trường/đáp án
- [x] T007 [P] Viết Vitest unit & integration tests trong `backend/src/modules/exam/__tests__/exam.test.ts` (bao phủ `TC-009`, `TC-010`, `TC-011`, kiểm tra khóa đề sau giao bài)

## Phase 3: Frontend Exam Authoring UI (`T-019` — Quân)

- [ ] T008 Tạo `frontend/src/features/exam/exam.api.ts` và `ExamListPage.tsx`
- [ ] T009 [US1] Xây dựng `ReadingExamEditor.tsx` & `QuestionTypeEditor.tsx`: hỗ trợ 1–3 passages giữ nguyên xuống dòng, nhóm câu hướng dẫn, kế thừa dạng câu liền trước, hộp thoại xác nhận khi đổi dạng câu đã có dữ liệu, thêm/xóa/đổi thứ tự
- [ ] T010 [US2][US3] Xây dựng `WritingExamEditor.tsx`, nút Lưu Nháp / Xuất bản, đánh dấu cảnh báo các câu thiếu đáp án và tự động cuộn tới câu lỗi đầu tiên
- [ ] T011 [P] Viết Playwright E2E test cho `TC-008` và 2 kịch bản nghiệm thu `UC-04` trong `e2e/tests/exam-authoring.spec.ts`
