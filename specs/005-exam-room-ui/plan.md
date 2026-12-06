# Implementation Plan: Exam Room UI (Mock Data) & Local Autosave Spike (F05 — Sprint 1)

**Branch**: `005-exam-room-ui` | **Date**: 2026-11-29 | **Spec**: [spec.md](spec.md)

**Input**: `specs/005-exam-room-ui/spec.md`, `docs/architecture/overall-design.md` (§1.2, §3.3), `docs/requirements/non-functional-requirements.md` (`NFR-REL-01..03`, `NFR-USA-01`)

## Summary

Sprint 1 triển khai 3 mảnh ghép cho phòng thi: (1) chốt wireframe & mockup IELTS on Computer (`T-013`), (2) dựng hoàn chỉnh giao diện phòng thi Reading & Writing chạy với mock data (`T-022`), và (3) thực hiện Spike kỹ thuật IndexedDB + queue đồng bộ nền + monotonic elapsed clock (`T-023`) làm nền tảng cho Sprint 2 (`T-027..T-029`).

## Technical Context

- **Language/Version**: TypeScript 5.8+, React 19 + Vite 6
- **Primary Dependencies**: React, `idb` (wrapper nhẹ cho IndexedDB) hoặc IndexedDB native wrapper, Vitest + Testing Library, Playwright
- **Storage**: Browser IndexedDB (tách theo `orgId/userId/attemptId`) cho draft cục bộ trong Spike
- **Testing**: Vitest (word counter, split-pane state, IndexedDB queue), Playwright (`TC-016`, `TC-018` trên `1280×720`)
- **Constraints**: Desktop `>= 1280×720`; lưu cục bộ `<= 1s`; chu kỳ flush sync nền `<= 10s`; font không chân (`Be Vietnam Pro` theo thiết kế phòng thi đã chốt tại `docs/design/design-1/exam-room/`).

## Constitution Check

- [x] Thuộc `frontend/src/features/exam-room/`.
- [x] Không nhúng đáp án vào mock DTO phòng thi (`NFR-SEC-02`).
- [x] Thiết kế local draft cô lập theo `orgId/userId/attemptId` (`overall-design.md` §3.1).

## Project Structure

```text
specs/005-exam-room-ui/
├── spec.md
├── plan.md
├── tasks.md
└── spike-autosave-adr.md            # Ghi chú quyết định kỹ thuật từ Spike T-023

frontend/src/features/exam-room/
├── mockData.ts                      # Mock Reading (1-3 passages, 3 dạng câu) & Writing Task 2
├── ExamRoomTopBar.tsx               # Tên thí sinh, đồng hồ đếm ngược (cảnh báo <= 5p), trạng thái lưu, nút Nộp bài
├── OfflineBanner.tsx                # Banner "Đang offline..." & cảnh báo khi còn < 5 phút
├── SplitPane.tsx                    # Thanh chia kéo đổi độ rộng, 2 pane cuộn độc lập
├── ReadingExamRoom.tsx              # Passage trái + câu hỏi phải + footer điều hướng
├── QuestionNavigatorFooter.tsx      # 3 trạng thái: đã trả lời / chưa trả lời / xem lại + click nhảy câu
├── WritingExamRoom.tsx              # Đề bài trái + editor phải + word counter realtime
├── SubmitConfirmModal.tsx           # Hiện số câu chưa làm (Reading) hoặc số từ / tối thiểu (Writing)
├── AutosaveDebugPanel.tsx           # Spike T-023: bảng đo, chỉ hiện với ?debug=autosave
├── storage/                         # Spike T-023 (chi tiết: spike-autosave-adr.md)
│   ├── syncTypes.ts                 # Kiểu wire API-29 (ReadingChange, WritingChange, SyncAck, ChangeOutcome)
│   ├── elapsedClock.ts              # anchorToken + performance.now() monotonic
│   ├── localDraftStore.ts           # IndexedDB store (ghi <= 1s), fallback bộ nhớ
│   ├── syncTransport.ts             # Interface SyncTransport + phân loại lỗi (Sprint 2 cài bản HTTP)
│   ├── mockSyncTransport.ts         # Server giả theo giao thức API-29 / §7.2
│   ├── syncQueue.ts                 # Hàng đợi đồng bộ nền <= 10s, retry, online/offline, pagehide keepalive
│   └── useAutosave.ts               # Hook nối vào ReadingExamRoom / WritingExamRoom
└── __tests__/
    ├── examRoom.test.tsx
    ├── examRoomAutosave.test.tsx
    ├── localDraftStore.test.ts
    └── syncQueue.test.ts

e2e/tests/
└── exam-room.spec.ts                # Playwright E2E cho TC-016, TC-018
```

## Đồng bộ API contract v1.1.1 (01/12/2026)

Nguồn: [03-api-contract-v1.1.md](<../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và OpenAPI YAML cùng thư mục.

- Sprint 2 dùng API-28 `startOrResume` (201 lần đầu / 200 tiếp tục cùng Attempt, khôi phục câu trả lời và thời gian theo server — FR-TAKE-07, NFR-REL-03), API-29 `syncAnswers`, API-30 `submitAttempt`, API-31 `getAttemptStatus`.
- Lần bắt đầu đầu tiên khi phiên còn ít hơn thời lượng + 30 giây → `401 REAUTH_REQUIRED`; UI giữ bản nháp cục bộ và yêu cầu đăng nhập lại đúng tài khoản.
- Spike T-023 cần lưu đủ `clientId`, `clientSeq`, `anchorToken`, `elapsedMs` cho từng change đang chờ (xem `LocalDraftRecord` trong spec.md); Service Worker cache shell để tải lại khi offline (contract §7.2).
