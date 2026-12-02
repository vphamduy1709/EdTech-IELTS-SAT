---
description: "Task list for F05 Exam Room UI (Mock Data) & Autosave Spike (Sprint 1)"
---

# Tasks: Exam Room UI (Mock Data) & Local Autosave Spike (F05 — Sprint 1)

**Input**: `specs/005-exam-room-ui/spec.md`, `specs/005-exam-room-ui/plan.md`
**Sprint Mapping**: `T-013` (Khánh, Quân), `T-022` (Quân), `T-023` (Vũ)

## Phase 1: Wireframe & Mockup Approval (`T-013` — Khánh, Quân)

- [ ] T001 [US1] Hoàn thiện wireframe màn hình Teacher/Student (`AUTH`, `CLS`, `EXM`, `ASG`) và lưu link/ảnh tham chiếu vào `docs/design/` (hoặc đính kèm PR)
- [ ] T002 [US1] Hoàn thiện mockup high-fidelity phòng thi Reading & Writing Task 2 theo bố cục IELTS on Computer (`>= 1280×720`, font không chân, trạng thái ≤ 5 phút, banner offline, modal nộp bài) và chốt duyệt nhóm (`TC-024`)

## Phase 2: Spike — Local Auto-Save & Background Sync (`T-023` — Vũ)

- [ ] T003 [US3] Tạo `frontend/src/features/exam-room/storage/localDraftStore.ts`: ghi IndexedDB theo key cô lập `orgId:userId:attemptId:questionId` trong `<= 1s` với monotonic `elapsedMs` (`performance.now()`)
- [ ] T004 [US3] Thêm hàng đợi đồng bộ nền (`<= 10s` flush, lắng nghe sự kiện `online`/`offline` và `beforeunload`/`pagehide` best-effort flush) gọi mock/stub sync endpoint
- [ ] T005 [US3] Viết tài liệu quyết định kỹ thuật tại `specs/005-exam-room-ui/spike-autosave-adr.md` (so sánh IndexedDB vs localStorage, xử lý offline reload, idempotency key) và unit test trong `localDraftStore.test.ts`

## Phase 3: Exam Room UI with Mock Data (`T-022` — Quân)

- [x] T006 [US2] Tạo `frontend/src/features/exam-room/mockData.ts` chứa 1 đề Reading (2 passages, đủ 3 dạng `mcq_single`, `tfng`, `gap_fill`) và 1 đề Writing Task 2 (`minWords = 250`) không chứa đáp án
- [x] T007 [P] [US2] Xây dựng `ExamRoomTopBar.tsx` (tên thí sinh, đồng hồ đổi màu khi `<= 5 phút`, chỉ báo trạng thái lưu) và `OfflineBanner.tsx`
- [x] T008 [P] [US2] Xây dựng `SplitPane.tsx` (kéo thanh chia đổi độ rộng, 2 bên cuộn độc lập)
- [x] T009 [US2] Xây dựng `ReadingExamRoom.tsx` và `QuestionNavigatorFooter.tsx` (hiển thị 3 trạng thái đã trả lời / chưa trả lời / đánh dấu xem lại, bấm nhảy câu trực tiếp)
- [x] T010 [US2] Xây dựng `WritingExamRoom.tsx` (đề bài trái, editor phải, bộ đếm từ realtime) và `SubmitConfirmModal.tsx`
- [x] T011 [P] [US2] Viết Vitest tests trong `frontend/src/features/exam-room/__tests__/examRoom.test.tsx` và Playwright E2E tests (`TC-016`, `TC-018`) trong `e2e/tests/exam-room.spec.ts`
