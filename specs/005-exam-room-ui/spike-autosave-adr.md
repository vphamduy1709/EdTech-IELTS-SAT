# ADR — Spike T-023: Tự lưu trên thiết bị (IndexedDB) & đồng bộ nền

| | |
| --- | --- |
| **Task** | `T-023` (Sprint 1, F05) — người phụ trách: Vũ |
| **Trạng thái** | Approved (PO duyệt ngày 2026-12-06) |
| **Ngày** | 2026-12-06 |
| **Yêu cầu** | `FR-TAKE-06`, `NFR-REL-01`, `NFR-REL-02`, `NFR-REL-03` (một phần), API contract v1.1.1 API-29 & §7.2 |
| **Dùng cho** | `T-027` (Attempt API), `T-028` (tự lưu phía giao diện), `T-029` (đồng hồ server, ân hạn), `T-036`, `T-047` |

## 1. Bối cảnh

Rủi ro kỹ thuật lớn nhất của phòng thi là mất bài khi rớt mạng hoặc tải lại trang. Spike này cần chứng minh trước Sprint 2:

1. Mỗi thay đổi được lưu trên máy trong **≤ 1 giây** (`NFR-REL-01`).
2. Thay đổi được đồng bộ lên server trong **≤ 10 giây** khi có mạng (`NFR-REL-01`).
3. Mất mạng vẫn làm bài được, hiện banner `"Đang offline – bài vẫn được lưu trên máy"`, có mạng lại thì tự đồng bộ (`NFR-REL-02`).

Phạm vi: client + server giả (`MockSyncTransport`) cài đặt đúng giao thức API-29. Chưa có Attempt API thật, đồng hồ server, ân hạn 30 giây, Service Worker (thuộc Sprint 2).

## 2. Kết quả đo

**Trình duyệt thật** (Chrome 158, `1280×720`, bản build production của `frontend/`, phòng thi mock với `?debug=autosave`):

| Kịch bản | Kết quả | Ngưỡng |
| --- | --- | --- |
| Trả lời 5 câu Reading → có đủ 5 bản ghi trong IndexedDB | 472 ms tính cả thời gian click 5 câu; mỗi lần ghi 10–21 ms | ≤ 1 s mỗi thay đổi |
| Server giả có đủ 5 câu | 1,29 s sau câu đầu tiên | ≤ 10 s |
| Offline (`context.setOffline(true)`) → trả lời câu 7–8 | Banner offline hiện, thanh trên ghi "Lưu trên máy", 2 change chờ trong IndexedDB | — |
| Có mạng lại | Server có đủ 7 câu sau 4–7 ms kể từ sự kiện `online` | ≤ 10 s |
| Tải lại trang Reading | Khôi phục đủ đáp án và cờ "Xem lại" | — |
| Gõ Writing liên tục rồi tải lại **ngay** | Giữ 64/75 ký tự (mất < 0,5 s gõ cuối) | ≤ 1 s |
| Gõ Writing, ngừng 1 s rồi tải lại | Giữ đủ bài | — |
| Tải lại khi đang offline | Trình duyệt **không mở được ứng dụng** (chưa có Service Worker) | Sprint 2, xem §5 |

**Tự động** (Vitest, chạy trong CI): 36 test trong `frontend/src/features/exam-room/__tests__/` (`localDraftStore.test.ts`, `syncQueue.test.ts`, `examRoomAutosave.test.tsx`, cộng 5 test T-022 cũ vẫn xanh). Đồng hồ ảo kiểm chứng mốc 1 s / 10 s; `fake-indexeddb` thay IndexedDB trong jsdom. Coverage thư mục `storage/` ≈ 98 % dòng.

## 3. Quyết định

### D1. IndexedDB, dùng API gốc (không thêm thư viện `idb`)

| Phương án | Ưu | Nhược | Kết luận |
| --- | --- | --- | --- |
| `localStorage` | Đồng bộ (sync), đơn giản | Chặn luồng chính, ~5 MB, chỉ chuỗi, không transaction → không cấp `clientSeq` an toàn giữa các tab; spec cấm dùng cho bài luận | Loại |
| IndexedDB + `idb` | API promise gọn | Thêm dependency; vẫn phải hiểu bẫy auto-commit transaction | Không cần |
| **IndexedDB gốc** | Không thêm dependency, transaction đọc-ghi nguyên tử, dung lượng lớn | Code callback dài hơn (~150 dòng, đã gói trong `IndexedDbDraftStore`) | **Chọn** |

Chỉ thêm `fake-indexeddb` vào **devDependencies** để test.

### D2. Lược đồ lưu trên máy

- Database `edtech-exam-room`, version 1.
- Store `drafts`, keyPath `key` = `${orgId}:${userId}:${attemptId}:${questionId}` (cô lập theo `overall-design.md` §3.1), index `byAttempt` theo `attemptKey`.
- Store `meta`: `clientId` và `seq:<clientId>`.
- **Mỗi câu một bản ghi giữ change mới nhất** (`LocalDraftRecord` trong `spec.md`): đáp án nguyên dòng + `clientId`, `clientSeq`, `anchorToken`, `elapsedMs`, `syncStatus` (`pending` | `synced` | `rejected`), `rejectCode`. Vì API-29 gửi nguyên dòng và server áp LWW theo câu, không cần lưu nhật ký từng phím.
- `savedAt` (giờ máy) chỉ để hiển thị, **không bao giờ gửi lên server**.

### D3. `clientId` / `clientSeq`

- `clientId`: UUID sinh một lần cho mỗi hồ sơ trình duyệt, lưu trong `meta`.
- `clientSeq` được đọc + tăng + ghi **trong cùng transaction `readwrite`** với bản ghi nháp. IndexedDB xếp hàng các transaction chồng phạm vi nên hai tab cùng mở không thể cấp trùng số (có test). Không cần BroadcastChannel/Web Locks.

### D4. Đồng hồ: `anchorToken` + `performance.now()`

- Mỗi change mang `anchorToken` (server ký) và `elapsedMs = performance.now() − lúc nhận anchor`. Client không gửi giờ máy; server suy ra `clientTs = giờ phát anchor + elapsedMs` (§7.2).
- Anchor được làm mới ở mỗi ACK của API-29 (và API-28/31). `anchorToken = null` → khóa sửa (hết giờ / bài đã đóng).
- Anchor **không lưu** xuống máy: `performance.now()` reset khi tải lại trang nên `elapsedMs` không còn liên tục. Sau khi tải lại, bản nháp được khôi phục ngay nhưng **khóa sửa** (fieldset `disabled`, textarea `readOnly`, banner "Đang kết nối lại") cho tới khi lấy được anchor mới. Change đang chờ vẫn giữ anchor + `elapsedMs` gốc và được gửi bình thường.

### D5. Nhịp ghi xuống máy

- Chọn đáp án, gắn cờ, điền từ: ghi ngay mỗi thay đổi.
- Bài luận: ghi **tối đa mỗi 400 ms với nội dung mới nhất** (throttle có trailing), không dùng debounce "đợi ngừng gõ".
  - *Phát hiện trong spike*: với debounce, gõ liên tục không tạo lần ghi nào; tải lại lúc đang gõ thì mất **cả bài** (tái hiện trên Chrome). Sau khi đổi sang throttle chỉ mất < 0,5 s gõ cuối.

### D6. Hàng đợi đồng bộ (`SyncQueue`)

- Change đầu tiên hẹn gửi sau **1 s**; change sau không đẩy lùi hạn → trễ tối đa ~1 s + thời gian mạng.
- **Single-flight**: chỉ một request tại một thời điểm; change phát sinh trong lúc gửi đi ở lượt kế tiếp ngay sau đó (có test).
- Batch tối đa 100 change; phần dư gửi tiếp ngay.
- Lỗi mạng hoặc 429/5xx: thử lại lùi dần 1 s → 2 s → 4 s → 5 s (mỗi 5 s sau đó). Ba lần thử đầu vẫn nằm trong 10 s.
- Nhận biết offline = `navigator.onLine === false` **hoặc** request thất bại (Wi-Fi có sóng nhưng không có Internet vẫn báo `onLine = true`).
- Sự kiện `online` → bỏ thời gian chờ, gửi ngay. `visibilitychange` sang `hidden` → gửi ngay.
- 401 → dừng, giữ bản nháp (Sprint 2: đăng nhập lại rồi API-28/31). 409 `ATTEMPT_CLOSED`/`GRACE_EXPIRED` → dừng. 400/403/404/413/422/409 `IDEMPOTENCY_CONFLICT` → dừng, báo lỗi.

### D7. Idempotency & xử lý ACK

- `operationKey`: UUID cho mỗi batch. Lỗi mạng/5xx (chưa rõ kết quả) → thử lại **cùng key** nếu batch không đổi, đúng quy ước sẵn có ở `lib/useIdempotencyKey.ts`.
- Mỗi change có `(clientId, clientSeq)` riêng; server giả phát hiện tái dùng seq với payload khác (`SEQUENCE_CONFLICT`).
- ACK chỉ đánh dấu `synced` khi `(clientId, clientSeq)` trùng bản ghi đang lưu → **ACK đến muộn không xóa change mới hơn** (có test).
- `SUPERSEDED` → lấy bản `canonical` của server làm đáp án trên máy. `REJECTED` → `syncStatus = "rejected"` + `rejectCode`, không gửi lại; UI hiện "Chưa đồng bộ được".
- Không xóa change nào khi chưa có ACK.

### D8. Rời trang (`pagehide`)

- Ghi ngay lần ghi bài luận đang hẹn (best-effort) và gửi các change đang chờ bằng `fetch(..., { keepalive: true })`.
- Body keepalive bị giới hạn **64 KB** (tổng các request keepalive đang bay): chỉ gửi các change vừa ≤ 60 KB; bài luận dài để lượt sau. Kết quả keepalive không được coi là thành công nếu không có ACK.
- Transaction IndexedDB lúc trang đang đóng **không chắc commit**. Vì vậy phải ghi ngay khi thay đổi (D5), không dựa vào `beforeunload`.

### D9. Khi trình duyệt chặn IndexedDB

`openDraftStore()` lùi về `MemoryDraftStore` (một số chế độ riêng tư, lỗi bảo mật). Phòng thi vẫn chạy, thanh trên ghi "Lưu tạm trong phiên". Mất khi tải lại trang.

### D10. Xóa bản nháp

Sau khi nộp bài (mô phỏng ACK đóng bài) gọi `clearAttempt(scope)`. Sprint 2: thêm xóa khi đăng xuất (sau cảnh báo + flush) và khi mất quyền (§7.2).

## 4. Cấu trúc mã (để Sprint 2 dùng lại)

```text
frontend/src/features/exam-room/storage/
├── syncTypes.ts          # Kiểu wire của API-29 (ReadingChange, WritingChange, SyncInput, SyncAck, ChangeOutcome…)
├── elapsedClock.ts       # anchorToken + performance.now()
├── localDraftStore.ts    # DraftStore: IndexedDbDraftStore, MemoryDraftStore, reduceOutcome()
├── syncTransport.ts      # Interface SyncTransport + phân loại lỗi
├── mockSyncTransport.ts  # Server giả: LWW, idempotency, cutoff, ân hạn 30 s (chỉ dùng cho spike/test)
├── syncQueue.ts          # Hàng đợi đồng bộ nền
└── useAutosave.ts        # Hook nối vào ReadingExamRoom / WritingExamRoom
```

`ReadingExamRoom`/`WritingExamRoom` nhận prop tùy chọn `autosave`. Không truyền thì giữ nguyên hành vi T-022 (5 test cũ không đổi). `AutosaveDebugPanel` chỉ hiện với `?debug=autosave`.

## 5. Việc chuyển cho Sprint 2

| Việc | Task |
| --- | --- |
| Viết `HttpSyncTransport` cài `SyncTransport` gọi API-28/29/31 (cookie phiên, header `Origin`, `keepalive`), thay `MockSyncTransport` trong `MockExamRoomPage`/trang làm bài thật | T-027, T-028 |
| Bảng journal `(clientId, clientSeq)` / receipt phía server: ERD v1 chưa có (contract §9, ASM-24). Cần chốt trước khi cài phát hiện `SEQUENCE_CONFLICT` thật | T-027 |
| **Service Worker** cache shell/asset + snapshot đề an toàn theo org/user/attempt. Chưa có thì tải lại khi offline không mở được ứng dụng (đã kiểm chứng) | T-028 |
| Đồng hồ đếm ngược theo `endsAt`/`serverNow` + monotonic; khóa editor tại `endsAt`; ân hạn 30 s. Đồng hồ mock hiện vẫn reset khi tải lại trang | T-029 |
| Cảnh báo "Cần kết nối lại trước khi hết giờ…" khi offline và còn < 5 phút (`NFR-REL-02`) | T-036 |
| Áp bản canonical từ thiết bị khác vào UI đang mở (hook đã có `onRemoteChange`, phòng thi chưa dùng) | T-028 |
| Đăng xuất: cảnh báo, flush, rồi xóa bản nháp; 401 `REAUTH_REQUIRED` → đăng nhập lại đúng tài khoản rồi API-28/31 | T-028 |
| Cân nhắc `navigator.storage.persist()` để giảm rủi ro trình duyệt tự dọn dữ liệu (Safari xóa dữ liệu site sau 7 ngày không dùng) | T-028 |
| E2E `TC-019`, `TC-020`, `TC-021` dùng `context.setOffline()` theo kịch bản ở §2 | T-047 |

## 6. Cách tự kiểm chứng

```bash
npm --prefix frontend test -- src/features/exam-room   # 36 test
npm --prefix frontend run dev
# Đăng nhập học sinh → /student/exam-room/reading?debug=autosave
# 1. Trả lời 5 câu → bảng đo: "Ghi xuống máy" vài chục ms, "Server đã nhận" tăng sau ~1 s
# 2. DevTools → Network → Offline (hoặc nút "Ngắt mạng (giả lập)") → banner offline, trả lời thêm
# 3. Bật mạng → "Server đã nhận" đủ câu trong vài giây
# 4. F5 → đáp án và cờ "Xem lại" còn nguyên
```
