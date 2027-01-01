# Feature Specification: Live Exam Room Client (F05 — Sprint 2, Stream B)

**Feature Branch**: `feat/T-028-autosave-ui`
**Created**: 2026-12-18
**Status**: Implemented, chờ review PR
**Sprint Tasks**: `T-028` (Vũ, hỗ trợ: Quân)
**Sources**: [`sprint-2-planning.md`](../../docs/planning/sprint-2-planning.md) (Stream B, `H4`/`H5`, §4 mục 6–8), `FR-TAKE-04`, `FR-TAKE-06`, `FR-TAKE-07`, `FR-TAKE-08`, `FR-TAKE-09`, `NFR-REL-01..03`, `NFR-TIME-01..02`, `NFR-SEC-01`, `BR-TAKE-04`, API contract v1.1.1 `API-28..31` & §7.2, ADR [`spike-autosave-adr.md`](../005-exam-room-ui/spike-autosave-adr.md) §5, wireframe `hs-bat-dau` và phòng thi (`docs/design/design-1/`)

## Phạm vi

Thay dữ liệu giả của phòng thi bằng API thật của Stream A (`specs/006-attempt-engine`): vào phòng thi từ trang "Trước khi thi", tự lưu trên máy và đồng bộ nền qua `API-29`, khôi phục khi tải lại hoặc đổi máy, đồng hồ theo giờ server, nộp bài (`API-30`) và tự nộp khi hết giờ, xử lý mất mạng, hết phiên và bài đã đóng.

**Ngoài phạm vi**: Service Worker cache app shell (hạng mục cộng thêm `D-10`, chưa làm: tải lại trang khi mất mạng hoàn toàn vẫn không mở được ứng dụng); trang kết quả `hs-ket-qua` (Stream C, `T-031`); E2E Playwright `TC-019..021` (Stream D, `T-036`/`T-047`).

## User Scenarios & Testing

### US1 (US-TAKE-01) — Vào phòng thi thật với đồng hồ theo server (P1)

Từ trang chi tiết bài (`hs-bat-dau`), học sinh bấm **Bắt đầu làm bài** / **Tiếp tục làm bài** → `/student/assignments/:assignmentId/exam` gọi `API-28` (giữ `operationKey` khi lỗi mạng) và hiển thị đề an toàn.

1. **[AC3-US-TAKE-01]** **Given** `API-28` trả `201/200`, **Then** phòng thi hiển thị đề Reading (MCQ theo id phương án, TFNG/YNNG theo `TRUE/FALSE/NOT_GIVEN`, điền từ, đoạn chung `{{q:id}}` đổi thành số câu) hoặc Writing; đồng hồ còn lại = `endsAt − serverNow`, đếm bằng `performance.now()` (đổi giờ máy không ảnh hưởng — `NFR-TIME-01`).
2. **[AC6-US-TAKE-01]** **Given** `401 REAUTH_REQUIRED`, `409 ASSIGNMENT_NOT_OPEN / ATTEMPT_CLOSED / ATTEMPT_EXPIRED / CLASS_ARCHIVED`, **Then** quay lại trang chi tiết với thông báo tương ứng; `REAUTH_REQUIRED` đổi nút thành **Đăng nhập lại**.
3. **[AC7-US-TAKE-01]** **Given** lỗi mạng/5xx, **Then** màn "Chưa kết nối được máy chủ" có nút **Thử lại** (cùng `operationKey`).

**History (US1):**
- v1 (2026-12-18, Vũ): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

### US2 (US-TAKE-05, US-TAKE-06) — Tự lưu trên máy, đồng bộ nền, chịu mất mạng (P1)

1. **[AC1-US-TAKE-05]** Mỗi thay đổi ghi IndexedDB ≤ 1 giây và gửi `API-29` ≤ 10 giây (`NFR-REL-01`); change chỉ mang `anchorToken` + `elapsedMs`, không có giờ máy.
2. **[AC2-US-TAKE-05]** Mất mạng: banner "Đang offline – bài vẫn được lưu trên máy" và vẫn làm bài được; có mạng lại thì tự đồng bộ (`NFR-REL-02`).
3. **[AC4-US-TAKE-06]** ACK `SUPERSEDED` (thiết bị khác ghi mới hơn) → áp bản canonical vào giao diện, trừ câu đang có lần ghi bài luận chờ.
4. **[AC7-US-TAKE-05]** Đang offline và còn dưới 5 phút: banner đổi thành cảnh báo "Cần kết nối lại trước khi hết giờ để bài làm được tính" (`BR-TAKE-03`).
5. **[AC8-US-TAKE-05]** Ghi IndexedDB lỗi: thanh đầu trang báo chưa lưu được trên máy; cảnh báo tự hết khi lưu lại được.

**History (US2):**
- v1 (2026-12-18, Vũ): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v3 (2027-01-01, Quang): `CR-13` / `D-20` — tách `AC7-US-TAKE-05` khỏi `AC2-US-TAKE-05`; thêm `AC8-US-TAKE-05`.

### US3 (US-TAKE-06) — Khôi phục khi tải lại / đổi máy (P1)

1. **[AC1-US-TAKE-06]** Mở lại: câu trả lời khởi tạo = bản server (`API-28 answers`) gộp với change trên máy **chưa được xác nhận**; change đã xác nhận nhường cho bản server. Server quyết định "bản cập nhật sau cùng" theo giờ server qua LWW của `API-29` (`NFR-REL-03`, `BR-TAKE-04`).
2. **[AC1-US-TAKE-06]** Thời gian còn lại lấy lại từ `API-28` (không reset).

**History (US3):**
- v1 (2026-12-18, Vũ): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

### US4 (US-TAKE-07, US-TAKE-08) — Nộp bài và tự nộp khi hết giờ (P1)

1. **[AC1-US-TAKE-07]** **Nộp bài**: hộp thoại xác nhận → `API-30 MANUAL` kèm mọi change chưa xác nhận (ghi ngay lần ghi bài luận đang hẹn trước khi lấy).
2. **[AC6-US-TAKE-08]** **Hết giờ** theo đồng hồ server: khóa sửa bài, hiện "Đã hết giờ làm bài", sau 1,5 giây gửi `API-30 AUTO`, thử lại mỗi 2 giây tới hết 30 giây ân hạn; quá ân hạn → màn "Đã hết giờ" (job server đóng bài, `FR-TAKE-09`).
3. **[AC5-US-TAKE-07]** Thành công hoặc `409 ATTEMPT_CLOSED/GRACE_EXPIRED` → xóa bản nháp trên máy, hiện màn kết thúc có liên kết về trang bài.
4. **[AC6-US-TAKE-07]** Lỗi mạng khi nộp: giữ hộp thoại và bài làm, nút **Thử nộp lại** dùng lại `operationKey` khi nội dung không đổi.

**History (US4):**
- v1 (2026-12-18, Vũ): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v3 (2027-01-01, Quang): `CR-13` / `D-20` — tách `AC6-US-TAKE-07` khỏi `AC1-US-TAKE-07`.

### US5 (US-AUTH-02, US-TAKE-05, US-TAKE-08) — Hết phiên, đăng xuất, bài đã đóng (P2)

1. **[AC3-US-AUTH-02]** `401` khi đồng bộ: dừng gửi, khóa sửa, giữ bản nháp, banner **Đăng nhập lại** → `/login?reauth=1&next=<phòng thi>`; đăng nhập lại đúng tài khoản thì quay về phòng thi và đồng bộ tiếp.
2. **[AC7-US-TAKE-08]** Bài đã đóng ở nơi khác (`409 ATTEMPT_CLOSED` hoặc `API-31 SUBMITTED`) → màn "Bài làm đã đóng", xóa bản nháp.
3. **[AC4-US-AUTH-02]** Đăng xuất (học sinh): đồng bộ các change đang chờ; còn change chưa lên được thì hỏi xác nhận; sau đó xóa mọi bản nháp của người dùng trên máy (ADR D10).
4. **[AC6-US-TAKE-05]** Xin `navigator.storage.persist()` (best-effort) khi mở phòng thi.

**History (US5):**
- v1 (2026-12-18, Vũ): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

## Requirements

- **FR-TAKE-04/06/07/08/09** phần giao diện như US1–US4; **NFR-REL-01..03**, **NFR-TIME-01..02** (phía client), **NFR-SEC-01** (đăng nhập lại khi phiên không đủ / hết hạn).
- Giữ nguyên phòng thi mô phỏng `/student/exam-room/{reading,writing}` (T-022, E2E hiện có).
- Không thêm dependency.

## Success Criteria

- **SC-001**: Vitest phủ US1–US5 (`liveExamRoom.test.tsx`, `liveSession.test.ts`, `httpSyncTransport.test.ts`, `logoutDrafts.test.ts`), toàn bộ test frontend xanh, `tsc`, `eslint`, `vite build` sạch.
- **SC-002**: Độ phủ thư mục `exam-room/live` ≥ 60% dòng (`NFR-MNT-01`).
- **SC-003**: `TC-019..021` (E2E) vẫn `pending` trong `traceability.json` cho tới khi Stream D viết Playwright; test unit gắn tag `[FR-*]/[NFR-*]`, không gắn `TC-xxx` để không đánh dấu nhầm là đã có E2E.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-12-18 | Vũ | Khởi tạo đặc tả `007-exam-room-live` cho Sprint 2 Stream B (`T-028`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-007-01..15` cho 15 tiêu chí nghiệm thu và thêm mục History; 6 tiêu chí chưa có test đủ được ghi `pending` trong `traceability.json`. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-007-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.3 | 2027-01-01 | Quang | Áp dụng `CR-13` / `D-20`: tách cảnh báo offline dưới 5 phút thành `AC7-US-TAKE-05`, lỗi khi nộp thành `AC6-US-TAKE-07`; thêm `AC8-US-TAKE-05`. Hành vi không đổi. |
