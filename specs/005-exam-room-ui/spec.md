# Feature Specification: Exam Room UI (Mock Data) & Local Autosave Spike (F05 — Sprint 1)

**Feature Branch**: `005-exam-room-ui`
**Created**: 2026-11-29
**Status**: Approved for Sprint 1
**Sprint Tasks**: `T-013` (Wireframe & Mockup — Khánh, Quân), `T-022` (Phòng thi dữ liệu giả — Quân), `T-023` (Spike tự lưu cục bộ & đồng bộ — Vũ)
**Sources**: `docs/requirements/functional-requirements.md` (`FR-TAKE-02..06`, `FR-TAKE-08`, `FR-TAKE-10`), `docs/requirements/non-functional-requirements.md` (`NFR-USA-01`, `NFR-REL-01..02`), `docs/requirements/business-rules.md` (`BR-TAKE-01`, `BR-TAKE-03`, `BR-TAKE-05`), `docs/requirements/use-case-specification.md` (`UC-06`)

> **Phạm vi Sprint 1 vs Sprint 2**: Sprint 1 tập trung hoàn thiện **UI/UX phòng thi chạy với dữ liệu giả** (`T-013`, `T-022`) và **Spike kỹ thuật lưu IndexedDB + đồng bộ nền** (`T-023`). Việc nối Attempt API thật, đồng hồ server-authoritative (`NFR-TIME-01/02`), ân hạn 30 giây và tự đóng bài nằm ở Sprint 2 (`T-027`, `T-028`, `T-029`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Wireframe & High-Fidelity Mockup of Exam Room (Priority: P1 — `T-013`)

Là đội ngũ phát triển (`Vũ`, `Quân`, `Khánh`, `Quang`), chúng tôi cần bộ wireframe cho toàn bộ màn hình Teacher/Student và mockup phòng thi IELTS on Computer (Reading & Writing Task 2) được cả nhóm duyệt trước khi code giao diện thật.

**Why this priority**: Chốt bố cục, bảng màu, font không chân và các trạng thái giao diện (`NFR-USA-01`) để `T-015`, `T-017`, `T-019`, `T-022` triển khai đồng bộ.

**Independent Test**: Review bộ wireframe/mockup so với ảnh tham chiếu IELTS on Computer (`TC-024`): có thanh trên cùng (tên thí sinh, đồng hồ, nút nộp bài), màn hình chia đôi, thanh điều hướng câu ở dưới, banner offline, modal nộp bài.

**Acceptance Scenarios**:

**Tiêu chí hoàn thành `T-013`** (review thủ công, đối chiếu `TC-024`; đây là tiêu chí của task thiết kế nên không có mã AC): **Given** bộ mockup phòng thi Reading & Writing Task 2 đã chốt tại [`docs/design/design-1/exam-room/wireframe.html`](../../docs/design/design-1/exam-room/wireframe.html), **When** đối chiếu với `NFR-USA-01`, **Then** màn hình thiết kế cho desktop `>= 1280×720`, dùng font không chân, thể hiện rõ 4 trạng thái (bình thường, cảnh báo ≤ 5 phút, banner offline, modal xác nhận nộp bài).

---

**Thiết kế đã chốt (PR #19, 04/12/2026)** — chi tiết tại [`docs/design/README.md`](../../docs/design/README.md):

- **Ứng dụng (17 màn, `design-1/app/`)**: Phương án B, sidebar trái thống nhất cho Teacher và Student; kiểu `Inset` (khung nội dung bo góc trên nền `#f4f4f6`, font `Inter`); sắc `Vivid` (CTA gradient, màu phân loại kỹ năng cố định); màu nhấn Xanh biển `--primary: #2563eb`, `--primary-ink: #1d4ed8`, `--accent-to: #7c3aed`; select/picker tự dựng; hỗ trợ desktop và mobile `375px`.
- **Phòng thi (`design-1/exam-room/`)**: Phương án B, trạng thái nổi rõ (đồng hồ giữa thanh trên, cờ Xem lại cạnh từng câu, tab chọn Part); kiểu `Luyện tập (Ấm)` (nền `#f7f6f3`, viền `#e7e5e0`, font `Be Vietnam Pro`); màu nhấn `#2563eb`; desktop-only `>= 1280×720`, thanh chia kéo được.
- Các màn Teacher soạn đề (`gv-de`, `gv-soan-reading`, `gv-soan-writing`) có vài chỗ được điều chỉnh để khớp API contract, xem mục "Điều chỉnh để khớp API contract" trong `docs/design/README.md`.

**History (US1):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — bỏ mã `AC-005-01`, chuyển thành tiêu chí hoàn thành của `T-013` vì đây là việc review thiết kế, không phải hành vi của User Story.

---

### User Story 2 (US-TAKE-02, US-TAKE-03, US-TAKE-04, US-TAKE-07) - Split-Screen Reading & Writing Exam Room with Mock Data (Priority: P1 — `T-022`)

Là một Student, tôi muốn làm bài thi Reading (chia đôi màn hình, kéo được thanh chia, thanh điều hướng 3 trạng thái, đánh dấu xem lại) và Writing Task 2 (đề bài trái, ô soạn thảo phải, bộ đếm từ thời gian thực) với dữ liệu giả để kiểm chứng trải nghiệm giống IELTS on Computer.

**Why this priority**: Phòng thi là điểm khác biệt cốt lõi của sản phẩm; chạy được ở Sprint 1 với dữ liệu giả giúp giảm rủi ro tích hợp Sprint 2.

**Independent Test**: Mở phòng thi Reading ở kích thước `1280×720` → kéo thanh chia đổi độ rộng, cuộn passage và câu hỏi độc lập, chọn đáp án + gắn cờ xem lại → thanh chân trang đổi màu đúng 3 trạng thái và bấm nhảy đúng câu (`TC-016`); mở Writing gõ text → word counter cập nhật realtime (`TC-018`).

**Acceptance Scenarios**:

1. **[AC1-US-TAKE-02]** **Given** phòng thi Reading với mock data 1–3 passages và 3 dạng câu (`mcq_single`, `tfng`, `gap_fill`), **When** kéo thanh chia giữa 2 pane và cuộn từng bên, **Then** độ rộng thay đổi mượt mà và 2 bên cuộn độc lập (`FR-TAKE-02`).
2. **[AC2-US-TAKE-02]** **Given** thanh điều hướng câu ở chân trang Reading, **When** học sinh trả lời câu 1, gắn cờ "Xem lại" câu 2, bỏ trống câu 3, **Then** chân trang hiển thị rõ 3 trạng thái (đã trả lời / xem lại / chưa trả lời) và bấm vào nhảy tới đúng câu (`FR-TAKE-03`, `FR-TAKE-10`, `TC-016`).
3. **[AC1-US-TAKE-04]** **Given** đồng hồ đếm ngược trên thanh trên cùng, **When** thời gian còn `<= 5 phút`, **Then** đồng hồ đổi sang màu cảnh báo (`FR-TAKE-04`).
4. **[AC1-US-TAKE-03]** **Given** phòng thi Writing Task 2, **When** học sinh gõ hoặc xóa nội dung trong ô soạn thảo, **Then** bộ đếm số từ cập nhật theo thời gian thực (`FR-TAKE-05`, `TC-018`) và hộp thoại xác nhận nộp bài hiển thị số từ hiện tại so với số từ tối thiểu (`BR-TAKE-05`).
5. **[AC1-US-TAKE-07]** **Given** Reading có câu chưa trả lời, **When** bấm Nộp bài, **Then** hộp thoại xác nhận nêu rõ số câu chưa trả lời (`FR-TAKE-08`).

**History (US2):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-TAKE-05) - Local Auto-Save (<= 1s) & Background Sync Spike (Priority: P1 — `T-023`)

Là một Technical Lead (`Vũ`), tôi cần một bản thử nghiệm (spike) chứng minh việc lưu thay đổi vào IndexedDB trong `<= 1 giây`, đồng bộ nền trong `<= 10 giây`, và vẫn tiếp tục lưu được khi mất mạng kèm ghi chú quyết định kỹ thuật cho Sprint 2.

**Why this priority**: Rủi ro kỹ thuật lớn nhất của dự án nằm ở cơ chế chống mất bài khi rớt mạng (`NFR-REL-01`, `NFR-REL-02`).

**Independent Test**: Trong bản spike, nhập thay đổi 5 câu → xác nhận IndexedDB ghi đủ trong `<= 1 giây`; tắt mạng (offline) nhập thêm → hiện banner `"Đang offline – bài vẫn được lưu trên máy"`; bật lại mạng → hàng đợi tự flush trong `<= 10 giây`.

**Acceptance Scenarios**:

1. **[AC1-US-TAKE-05]** **Given** người dùng thay đổi câu trả lời trong bản thử spike, **When** đo thời gian ghi xuống IndexedDB, **Then** bản ghi cục bộ hoàn tất trong `<= 1 giây` (`NFR-REL-01`).
2. **[AC2-US-TAKE-05]** **Given** trình duyệt mất mạng (`navigator.onLine === false` hoặc request fail), **When** tiếp tục trả lời câu hỏi, **Then** dữ liệu vẫn lưu cục bộ vào queue và hiển thị thanh `"Đang offline – bài vẫn được lưu trên máy"`; khi có mạng lại thì tự động đồng bộ trong `<= 10 giây` (`NFR-REL-02`).

**History (US3):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### Edge Cases

- Màn hình nhỏ hơn `1280×720`: hiển thị thông báo khuyến nghị dùng máy tính màn hình tối thiểu `1280×720` (`NFR-USA-01`).
- Không dùng `localStorage` cho dữ liệu bài luận/đáp án dung lượng lớn hoặc không có key cô lập — Spike (`T-023`) cần thiết kế key IndexedDB tách theo `(orgId, userId, attemptId)` (`overall-design.md` §3.1).
- Mock data trong `T-022` **không** để logic chấm/lộ đáp án vào DTO phòng thi để tương thích ngay với `NFR-SEC-02` ở Sprint 2.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-TAKE-02**: Giao diện Reading chia đôi màn hình (passage trái, câu hỏi phải), kéo được thanh chia, mỗi bên cuộn độc lập.
- **FR-TAKE-03**: Thanh điều hướng câu ở chân trang hiển thị 3 trạng thái và bấm nhảy câu trực tiếp.
- **FR-TAKE-04**: Đồng hồ đếm ngược trên thanh trên cùng đổi màu cảnh báo khi còn `<= 5 phút`.
- **FR-TAKE-05**: Giao diện Writing Task 2 gồm đề bài bên trái, ô soạn thảo bên phải, bộ đếm từ thời gian thực.
- **FR-TAKE-06 / NFR-REL-01..02 (Spike)**: Lưu cục bộ `<= 1s` trên thiết bị, đồng bộ nền `<= 10s`, hỗ trợ làm bài offline và tự đồng bộ khi có mạng.
- **FR-TAKE-08**: Hộp thoại xác nhận nộp bài hiển thị số câu chưa trả lời (Reading) hoặc số từ hiện tại / tối thiểu (Writing).
- **FR-TAKE-10**: Đánh dấu "Xem lại" cho từng câu.
- **NFR-USA-01**: Hỗ trợ máy tính `>= 1280×720`, font không chân, bố cục theo IELTS on Computer.

### Key Entities (Client-Side State & Spike Storage)

- **MockExamSession**: Cấu trúc đề Reading (passages, question groups, 3 loại câu hỏi) và Writing Task 2 (`prompt`, `minWords`) không chứa đáp án.
- **LocalDraftRecord (IndexedDB)**: `{ key: "${orgId}:${userId}:${attemptId}:${questionId}", clientId, clientSeq, anchorToken, elapsedMs, value | essay, markedForReview, syncStatus: "pending" | "synced" | "rejected", rejectCode }`. `rejected` dùng cho change server trả `REJECTED` (không gửi lại, UI báo cho học sinh) — bổ sung khi làm Spike `T-023`, xem [`spike-autosave-adr.md`](spike-autosave-adr.md). `clientId` là UUID của trình duyệt, `clientSeq` tăng dần theo `clientId`, `anchorToken` do server ký và giữ nguyên cho change đang chờ; client không gửi giờ máy (API contract v1.1 §7.2, ReadingChange/WritingChange).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Bộ wireframe & mockup (`T-013`) được cả nhóm duyệt và khớp ảnh tham chiếu IELTS on Computer (`TC-024`).
- **SC-002**: `TC-016` và `TC-018` chạy Pass trên Chrome, Edge, Firefox ở độ phân giải `1280×720`.
- **SC-003**: Spike `T-023` có mã thử nghiệm chạy được + tài liệu quyết định kỹ thuật (`ADR` hoặc `research.md`) ghi rõ cách dùng IndexedDB, `performance.now()` monotonic clock và cơ chế retry sync cho Sprint 2.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-29 | Team (Spec Kit) | Khởi tạo và phê duyệt đặc tả `005-exam-room-ui` cho Sprint 1 (`T-013`, `T-022`, `T-023`). |
| 1.1 | 2026-12-04 | Team | Ghi nhận thiết kế `design-1` đã chốt (PR #19) và bổ sung trạng thái `rejected` cho `LocalDraftRecord` từ Spike `T-023`. |
| 1.2 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-005-01..08` cho 8 kịch bản nghiệm thu và thêm mục History. |
| 1.3 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-005-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
