# Implementation Plan: Live Exam Room Client (F05 — Sprint 2, Stream B)

**Spec**: [`spec.md`](spec.md) · **Task**: `T-028`

## Kiến trúc

```text
StudentAssignmentDetail (hs-bat-dau) ──navigate──▶ /student/assignments/:id/exam
LiveExamRoomPage
 ├─ API-28 startAttempt (operationKey giữ khi lỗi mạng)
 ├─ fromSafeExam(SafeExamDto) → ExamModel          (examModel.ts)
 ├─ localDeadlineOf(timing, receivedAt)             (live/liveSession.ts)
 ├─ useAutosave({ transport: HttpSyncTransport, initialAnchor, serverAnswers })
 │    ├─ IndexedDbDraftStore / MemoryDraftStore      (T-023)
 │    ├─ SyncQueue → HttpSyncTransport → API-29 / API-31 (keepalive khi pagehide)
 │    └─ mergeRestored(server, local)                (NFR-REL-03)
 ├─ ReadingExamRoom / WritingExamRoom (exam, live = { submit, endsAt, onTimeUp, notice })
 │    └─ ExamRoom: useRemainingSeconds(endsAt) · OfflineBanner(nearDeadline) · SubmitConfirmModal(busy, error)
 └─ submit(MANUAL|AUTO) → API-30 → clear() → LiveExamFinished
AppLayout.onLogout → flushUserDrafts → confirm → clearUserDrafts → signOut
LoginPage ?reauth=1&next=… → signOut rồi đăng nhập, quay về `next` (safeNextPath)
```

## Quyết định

| # | Quyết định | Lý do |
| --- | --- | --- |
| B1 | Gọi API phòng thi bằng `attemptCall` riêng (không qua `apiRequest`) | Cần `keepalive`, timeout, phân loại lỗi cho `SyncQueue`, và tự xử lý 401 để không mất ngữ cảnh phòng thi |
| B2 | Mô hình đề chung `ExamModel` cho đề giả và `SafeExamDto` | Một giao diện cho cả phòng thi mô phỏng (E2E cũ) và phòng thi thật; giá trị đáp án là giá trị wire của API-29 |
| B3 | Khôi phục: server làm trọng tài | Client không biết `clientTs` của change trên máy (chỉ có anchor + elapsedMs); hiển thị change `pending`, để LWW của server trả canonical |
| B4 | Đồng hồ = `receivedAt + (endsAt − serverNow)` theo `performance.now()` | Không phụ thuộc giờ máy; trễ mạng làm về 0 sớm hơn, an toàn với cutoff |
| B5 | Tự nộp sau 1,5 giây, thử lại mỗi 2 giây tới `closeAt` | `API-30` từ chối `AUTO` trước `endsAt` (422); đồng hồ client có thể sớm hơn server một khoảng trễ mạng |
| B6 | Đăng nhập lại qua `/login?reauth=1&next=` | Kết thúc phiên ở trang đăng nhập, tránh `ProtectedRoute` đẩy về `/login` mất `next`; không xóa bản nháp |
| B7 | Không gắn tag `TC-019..021` cho test unit | Các TC này là E2E của Stream D; gắn tag sẽ buộc `traceability.json` ghi `implemented` |
| B8 | Chưa làm Service Worker | Hạng mục cộng thêm `D-10`; giới hạn đã ghi trong sprint-2-planning §4 |

## Kiểm chứng

```bash
npm --prefix frontend test            # 163 test
npm --prefix frontend run lint && npm --prefix frontend run build
node scripts/check-traceability.mjs
```
