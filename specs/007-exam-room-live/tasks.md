---
description: "Task list for F05 Live Exam Room Client (Sprint 2, Stream B)"
---

# Tasks: Live Exam Room Client (F05 — Sprint 2, Stream B)

**Input**: `specs/007-exam-room-live/spec.md`, `plan.md` · **Sprint Mapping**: `T-028` (Vũ, hỗ trợ Quân)

## Phase 1: Nền tảng

- [x] T001 `frontend/src/features/exam-room/live/attempt.api.ts`: kiểu `API-28..31`, `attemptCall` (cookie, timeout, keepalive, phân loại lỗi)
- [x] T002 `live/httpSyncTransport.ts`: `SyncTransport` thật (API-29, resume qua API-31, `closed` khi đã nộp)
- [x] T003 `examModel.ts`: `ExamModel`, `fromSafeExam`, mô hình đề giả; `ReadingExamRoom`/`WritingExamRoom` nhận `exam`

## Phase 2: Phòng thi thật (US1–US4)

- [x] T004 `useAutosave`: `initialAnchor`, `serverAnswers` + `mergeRestored`, `remote` (canonical), `blocked`, `flushWrites`, `pendingChanges`, `storage.persist()`
- [x] T005 `useRemainingSeconds` theo `endsAt` server, `onTimeUp`; `OfflineBanner` cảnh báo ≤ 5 phút; `SubmitConfirmModal` trạng thái đang nộp / lỗi
- [x] T006 `live/LiveExamRoomPage.tsx` + route `/student/assignments/:assignmentId/exam`: start/resume, nộp MANUAL, tự nộp AUTO trong ân hạn, màn kết thúc
- [x] T007 Trang chi tiết bài (`hs-bat-dau`): lưu ý trước khi thi, nút Bắt đầu/Tiếp tục, thông báo lỗi khi mở bài

## Phase 3: Phiên & đăng xuất (US5)

- [x] T008 401 khi đồng bộ → banner Đăng nhập lại; `LoginPage ?reauth=1&next=` + `safeNextPath`
- [x] T009 `live/logoutDrafts.ts` + `AppLayout`: đồng bộ, cảnh báo, xóa bản nháp theo người dùng (`DraftStore.listUserDrafts/clearUser`)

## Phase 4: Kiểm thử & tài liệu

- [x] T010 Vitest: `liveExamRoom.test.tsx` (11 kịch bản), `liveSession.test.ts`, `httpSyncTransport.test.ts`, `logoutDrafts.test.ts`, `roleHome.test.ts`, bổ sung `localDraftStore.test.ts`
- [x] T011 Cập nhật E2E `assignment.spec.ts` (nút Bắt đầu làm bài thay chữ "Phòng làm bài chưa khả dụng.")
- [ ] T012 Kiểm tra thủ công trên staging với backend thật (Chrome, Edge, Firefox ≥ 1280×720): mất mạng, tải lại, hết giờ
- [x] T013 (Stream D) Playwright `TC-019`, `TC-020`, `TC-021` trên route phòng thi thật — đạt local Chromium, Firefox, Edge trong nhánh tích hợp [T-045](../../docs/planning/uat-t045.md), 28/12/2026.
- [ ] T014 (Tùy chọn `D-10`) Service Worker cache app shell
