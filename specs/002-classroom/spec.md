# Feature Specification: Class Management & Schedules (F02)

**Feature Branch**: `002-classroom`
**Created**: 2026-11-29
**Status**: Approved for Sprint 1
**Sprint Tasks**: `T-016` (CLS Backend — Vũ), `T-017` (CLS Frontend — Quân)
**Sources**: `docs/requirements/functional-requirements.md` (`FR-CLS-01..06`), `docs/requirements/business-rules.md` (`BR-CLS-01..08`), `docs/requirements/use-case-specification.md` (`UC-02`, `UC-03`), `docs/architecture/database-design.md` (§5)

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-CLS-01, US-CLS-02) - Teacher Creates, Edits & Archives Classes with Join Code (Priority: P1)

Là một Teacher, tôi muốn tạo, sửa và lưu trữ lớp học (gồm tên, mô tả, band mục tiêu) và quản lý mã tham gia 6 ký tự (bao gồm tạo lại mã) để tổ chức học sinh theo từng lớp.

**Why this priority**: Lớp học là đơn vị tổ chức cốt lõi để học sinh tham gia và giáo viên giao bài (`ASG`).

**Independent Test**: Teacher tạo lớp mới → nhận mã 6 ký tự; sửa tên lớp → cập nhật thành công; bấm tạo lại mã → mã cũ mất hiệu lực; lưu trữ lớp khi không còn Attempt đang mở.

**Acceptance Scenarios**:

1. **[AC1-US-CLS-01]** **Given** Teacher đã đăng nhập, **When** tạo lớp với tên, mô tả, band mục tiêu, **Then** server tạo `classes` với `join_code` 6 ký tự chữ hoa (bỏ `0/O`, `1/I/L`) và `status='active'`.
2. **[AC1-US-CLS-02]** **Given** lớp đang hoạt động, **When** Teacher tạo lại mã (`POST /api/v1/classes/{classId}/join-code`), **Then** mã mới ghi đè mã cũ, mã cũ không dùng để tham gia được nữa nhưng học sinh đã ghi danh không bị ảnh hưởng (`BR-CLS-03`).
3. **[AC2-US-CLS-01]** **Given** lớp không còn Attempt chưa đóng và không còn bài giao chưa qua deadline, **When** Teacher bấm Lưu trữ (`archive`), **Then** lớp chuyển `status='archived'`, `archived_at=now()`, mã tham gia hết hiệu lực, ẩn khỏi danh sách lớp đang học của Student nhưng vẫn giữ dữ liệu bài/điểm cũ chỉ đọc (`BR-CLS-02`).
4. **[AC3-US-CLS-01]** **Given** lớp còn Attempt chưa đóng hoặc còn bài giao chưa qua deadline, **When** Teacher bấm Lưu trữ, **Then** server từ chối (`409 CLASS_BUSY`) và lớp giữ `status='active'` (`BR-CLS-02`).
5. **[AC4-US-CLS-01]** **Given** lớp đã `archived`, **When** Teacher sửa lớp, tạo buổi học, hoặc Student bắt đầu làm bài của lớp, **Then** server từ chối (`409 CLASS_ARCHIVED`) và không ghi dữ liệu mới (`BR-CLS-02`).
6. **[AC5-US-CLS-01]** **Given** Teacher đang tạo hoặc sửa lớp, **When** tên lớp rỗng hoặc band mục tiêu không thuộc 0–9 bước 0,5, **Then** server trả `422`, giao diện báo lỗi tại ô tương ứng và giữ dữ liệu đã nhập.

**History (US1):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v3 (2027-01-01, Quang): `CR-13` / `D-20` — thêm kịch bản AC3–AC5 của `US-CLS-01`.

---

### User Story 2 (US-CLS-03) - Student Joins Multiple Classes by 6-Char Code (Priority: P1)

Là một Student, tôi muốn nhập mã 6 ký tự để xem thông tin lớp/giáo viên rồi xác nhận tham gia, và có thể học nhiều lớp cùng lúc.

**Why this priority**: Đường dẫn chính để học sinh vào hệ sinh thái lớp học và nhận bài tập.

**Independent Test**: Student nhập mã lớp hợp lệ → xem trước tên lớp + giáo viên → xác nhận tham gia → lớp xuất hiện trong danh sách lớp của Student (`TC-006`).

**Acceptance Scenarios**:

1. **[AC1-US-CLS-03]** **Given** Student nhập mã 6 ký tự (không phân biệt hoa/thường), **When** gọi `join-preview`, **Then** hệ thống hiển thị tên lớp và tên giáo viên để xác nhận (`BR-CLS-04`).
2. **[AC1-US-CLS-03]** **Given** mã hợp lệ của lớp `active`, **When** Student xác nhận tham gia, **Then** tạo `enrollments` (hoặc kích hoạt lại `removed_at = NULL` nếu từng bị xóa khỏi lớp).
3. **[AC2-US-CLS-03]** **Given** mã không tồn tại, đã bị thay thế, hoặc thuộc lớp `archived`, **When** Student nhập mã, **Then** hệ thống báo `"Mã lớp không hợp lệ"` và không tạo ghi danh (`BR-CLS-05`).
4. **[AC3-US-CLS-03]** **Given** Student đã ở trong lớp đó, **When** nhập lại mã, **Then** hệ thống thông báo đã tham gia và mở trang lớp, không tạo bản ghi thứ hai.

**History (US2):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-CLS-04) - Teacher Manages Roster & Removes Student (Priority: P2)

Là một Teacher, tôi muốn xem danh sách học sinh trong lớp và xóa học sinh khỏi lớp khi học sinh nghỉ học mà vẫn giữ lại thống kê điểm cũ của mình.

**Why this priority**: Quản lý sĩ số lớp thực tế trong quá trình dạy.

**Independent Test**: Teacher xem danh sách lớp, xóa một học sinh không còn Attempt mở → `enrollments.removed_at` được gán, học sinh không còn thấy lớp nhưng dữ liệu bài làm cũ của lớp vẫn còn cho Teacher (`TC-005`).

**Acceptance Scenarios**:

1. **[AC1-US-CLS-04]** **Given** Student không còn Attempt đang mở trong lớp, **When** Teacher xác nhận xóa Student khỏi lớp, **Then** server set `removed_at = now()`, Student mất quyền xem lớp/bài/lịch của lớp đó.
2. **[AC2-US-CLS-04]** **Given** Student vẫn còn Attempt chưa đóng (`in_progress`) trong lớp, **When** Teacher thử xóa Student đó, **Then** server từ chối (`409`) để tránh hỏng dữ liệu bài đang thi (`BR-CLS-06`).

**History (US3):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 4 (US-CLS-05, US-CLS-06) - Class Sessions & Upcoming Schedule (Priority: P2)

Là một Teacher, tôi muốn tạo lịch buổi học kèm link Google Meet/Zoom dán tay; và là một Student, tôi muốn xem lịch các buổi sắp tới của mọi lớp mình tham gia để bấm vào học ngay.

**Why this priority**: Gom lịch học và link phòng học vào cùng nền tảng thay cho nhắn rời rạc trên Zalo.

**Independent Test**: Teacher tạo buổi học có `ends_at > starts_at` và URL hợp lệ → Student mở trang lịch thấy buổi học đó và bấm được link (`TC-007`).

**Acceptance Scenarios**:

1. **[AC2-US-CLS-05]** **Given** Teacher tạo buổi học cho lớp mình sở hữu, **When** `ends_at <= starts_at` hoặc `meeting_url` không phải URL hợp lệ, **Then** server trả `422` báo lỗi tại ô tương ứng (`BR-CLS-07`).
2. **[AC1-US-CLS-06]** **Given** Student đã tham gia 2 lớp có buổi học sắp tới, **When** gọi `GET /api/v1/class-sessions/upcoming`, **Then** nhận danh sách buổi học chưa kết thúc (`ends_at > now`, gồm buổi đang diễn ra), có `className`, sắp xếp theo `starts_at` rồi `id`, có phân trang, của các lớp mình có `enrollments.removed_at IS NULL` và lớp chưa bị ẩn (`BR-CLS-08`, API contract v1.1.1).
3. **[AC1-US-CLS-05]** **Given** Teacher sở hữu lớp đã có buổi học, **When** mở chi tiết lớp (`GET /api/v1/classes/{classId}`), **Then** nhận thêm `sessions` gồm mọi buổi học của lớp để xem lịch (`FR-CLS-05`, US-CLS-05 AC1).

**History (US4):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### Edge Cases

- Teacher A không được xem/sửa/lưu trữ/tạo buổi học cho lớp của Teacher B (`404`/`403` theo scope).
- Khi sinh mã `join_code` 6 ký tự bị trùng `UNIQUE(join_code)` trong DB: tự sinh lại và retry tối đa vài lần.
- Lưu trữ `starts_at`, `ends_at` theo UTC (`timestamptz`) để không lỗi khi buổi học qua nửa đêm hoặc lệch múi giờ.
- `FR-CLS-07` (Nhận xét sau buổi học — `session_notes`) là `SHOULD`, **không nằm trong phạm vi Sprint 1**.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-CLS-01**: Teacher tạo, sửa và lưu trữ (`archive`) lớp với tên, mô tả, band mục tiêu.
- **FR-CLS-02**: Mỗi lớp có mã tham gia 6 ký tự; Teacher có thể tạo lại mã.
- **FR-CLS-03**: Student nhập mã lớp để tham gia; một học sinh có thể học nhiều lớp.
- **FR-CLS-04**: Teacher xem danh sách học sinh trong lớp và xóa (xóa mềm) học sinh khỏi lớp.
- **FR-CLS-05**: Teacher tạo buổi học (thời gian bắt đầu, kết thúc, link Google Meet/Zoom dán tay).
- **FR-CLS-06**: Student xem lịch các buổi sắp tới của mọi lớp đang tham gia và bấm vào link phòng học.

### Key Entities

- **Class (`classes`)**: `id`, `org_id`, `owner_id`, `name`, `description`, `target_band`, `join_code`, `status` (`active` | `archived`), `archived_at`.
- **Enrollment (`enrollments`)**: `id`, `class_id`, `student_id`, `joined_at`, `removed_at`, `removed_by`.
- **ClassSession (`class_sessions`)**: `id`, `class_id`, `starts_at`, `ends_at`, `meeting_url`, `created_by`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `TC-005`, `TC-006`, `TC-007` trong `docs/planning/testing-and-quality.md` đều `Pass`.
- **SC-002**: Integration test chứng minh phân quyền sở hữu: Teacher khác và Student không thuộc lớp bị từ chối khi truy cập dữ liệu lớp (`FR-AUTH-03`).
- **SC-003**: Độ phủ test module `classroom` đạt `>= 60%`.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-29 | Team (Spec Kit) | Khởi tạo và phê duyệt đặc tả `002-classroom` cho Sprint 1 (`FR-CLS-01..06`, `UC-02`, `UC-03`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-002-01..12` cho 12 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-002-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.3 | 2027-01-01 | Quang | Áp dụng `CR-13` / `D-20`: thêm kịch bản `AC3-US-CLS-01`, `AC4-US-CLS-01`, `AC5-US-CLS-01` cho luồng lỗi của lớp. Hành vi không đổi. |
