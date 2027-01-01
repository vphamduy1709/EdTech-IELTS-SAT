# Feature Specification: Assignments & Deadlines (F04)

**Feature Branch**: `004-assignment`
**Created**: 2026-11-29
**Status**: Approved for Sprint 1
**Sprint Tasks**: `T-020` (ASG Backend — Quang), `T-021` (ASG Frontend — Quân)
**Sources**: `docs/requirements/functional-requirements.md` (`FR-ASG-01..04`), `docs/requirements/business-rules.md` (`BR-ASG-01..08`), `docs/requirements/use-case-specification.md` (`UC-05`), `docs/architecture/database-design.md` (§7)

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-ASG-01) - Teacher Assigns Published Exam to Class with Deadline (Priority: P1)

Là một Teacher, tôi muốn giao một đề thi đã xuất bản cho lớp mình sở hữu, thiết lập thời điểm mở (`opens_at`), hạn nộp (`due_at`) và thời lượng làm bài (`duration_minutes`), đồng thời tự động khóa đề thi để không bị sửa lệch đáp án.

**Why this priority**: Cầu nối giữa Ngân hàng đề (`EXM`) và Lớp học (`CLS`).

**Independent Test**: Teacher giao đề đã xuất bản với `due_at > opens_at` và `duration_minutes > 0` → Assignment được tạo, `exams.locked_at` được gán; thử giao đề đang `draft` → bị từ chối (`TC-012`).

**Acceptance Scenarios**:

1. **[AC1-US-ASG-01]** **Given** Teacher chọn một lớp mình sở hữu và một đề ở trạng thái `published` (đề Reading phải có `band_scales` khớp tổng số câu), **When** nhập `opens_at`, `due_at > opens_at`, `duration_minutes > 0` và bấm Giao bài, **Then** server tạo `assignments`, set `exams.locked_at = now()` nếu chưa khóa (`BR-ASG-01`, `BR-ASG-02`).
2. **[AC2-US-ASG-01]** **Given** đề đang ở trạng thái `draft`, `due_at <= opens_at`, hoặc `duration_minutes <= 0`, **When** Teacher gửi yêu cầu giao bài, **Then** server từ chối (`409 EXAM_NOT_PUBLISHED` cho đề Nháp; `422 INVALID_ASSIGNMENT_WINDOW` cho thời gian sai) và báo lỗi rõ ràng.
3. **[AC3-US-ASG-01]** **Given** đề Reading `published` nhưng không có `band_scales` khớp tổng số câu, **When** Teacher gửi yêu cầu giao bài, **Then** server từ chối (`503 READING_CONFIG_UNAVAILABLE`) và `exams.locked_at` vẫn rỗng (`BR-ASG-01`).
4. **[AC4-US-ASG-01]** **Given** lớp đã `archived`, **When** Teacher gửi yêu cầu giao bài, **Then** server từ chối (`409 CLASS_ARCHIVED`) và không tạo `assignments` (`BR-CLS-02`).

**History (US1):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — tách ý chưa có bảng quy đổi của `AC2-US-ASG-01` thành `AC3-US-ASG-01`; thêm `AC4-US-ASG-01`.

---

### User Story 2 (US-ASG-02, US-ASG-03) - Student Views Assignment List & 5 Computed Statuses (Priority: P1)

Là một Student, tôi muốn xem danh sách bài được giao ở các lớp mình tham gia kèm trạng thái chính xác (`Chưa mở`, `Đang mở`, `Đã nộp`, `Đã chấm`, `Quá hạn`) và chỉ bắt đầu làm bài được khi đang trong khung thời gian mở.

**Why this priority**: Học sinh biết bài nào sắp hết hạn, bài nào đã chấm, và bị chặn đúng ngoài khoảng `[opens_at, due_at]`.

**Independent Test**: Tạo các Assignment với mốc thời gian khác nhau và Attempt tương ứng → kiểm tra Student thấy đủ 5 trạng thái và không thể bắt đầu ngoài `[opens_at, due_at]` (`TC-012`, `TC-013`).

**Acceptance Scenarios**:

1. **[AC1-US-ASG-03]** **Given** Student mở danh sách bài được giao, **When** server tính trạng thái theo `now()` và bảng `attempts`, **Then** trả chính xác 1 trong 5 trạng thái (`BR-ASG-06`):
   - `Chưa mở`: `now() < opens_at`
   - `Đang mở`: `opens_at <= now() <= due_at` và chưa có attempt hoặc attempt `in_progress`
   - `Đã nộp`: attempt `submitted` và `result_status = 'pending'`
   - `Đã chấm`: `result_status = 'graded'`
   - `Quá hạn`: `now() > due_at` và không có attempt
2. **[AC2-US-ASG-02]** **Given** Student mới gia nhập lớp sau khi Teacher đã giao bài, **When** mở danh sách bài của lớp đó trong khoảng `[opens_at, due_at]`, **Then** vẫn nhìn thấy và làm được bài (`BR-ASG-07`).

**History (US2):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-ASG-04) - Teacher Tracks Class Submissions (Priority: P2)

Là một Teacher, tôi muốn xem danh sách nộp bài của từng Assignment (ai đã nộp, nộp lúc nào, điểm bao nhiêu, ai chưa nộp) để đôn đốc và chấm bài.

**Why this priority**: Giúp giáo viên kiểm soát tiến độ làm bài của cả lớp thay vì phải hỏi tay trên Zalo.

**Independent Test**: Teacher mở trang chi tiết submissions của một Assignment → thấy đầy đủ tất cả học sinh active trong lớp, trạng thái nộp, `submitted_at`, `band` (nếu đã chấm/công bố) và danh sách người chưa nộp (`TC-014`).

**Acceptance Scenarios**:

1. **[AC1-US-ASG-04]** **Given** lớp có học sinh đã nộp và học sinh chưa nộp, **When** Teacher gọi `GET /api/v1/assignments/{assignmentId}/submissions`, **Then** danh sách gồm học sinh đang ghi danh và cả học sinh đã nộp rồi bị xóa khỏi lớp (BR-CLS-06), mỗi dòng có `attemptId`, thời điểm nộp, điểm hoặc trạng thái chưa nộp (`BR-ASG-08`, SubmissionRow trong API contract v1.1).

**History (US3):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### Edge Cases

- Đề Reading chưa có bảng quy đổi `band_scales` khớp tổng số câu của đề: chặn giao bài (`BR-ASG-01`).
- Teacher A không được giao bài cho lớp của Teacher B hoặc giao đề của Teacher khác (`403`/`404`).
- `FR-ASG-02` (chặn tạo Attempt ngoài `[opens_at, due_at]`) phải được kiểm tra ở server theo DB `now()`, không tin giờ client.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-ASG-01**: Teacher giao đề đã xuất bản cho lớp với `opens_at`, `due_at`, `duration_minutes`.
- **FR-ASG-02**: Ngoài khoảng `[opens_at, due_at]`, hệ thống không cho bắt đầu làm bài; cổng tự đóng khi quá `due_at`.
- **FR-ASG-03**: Student thấy danh sách bài được giao với 5 trạng thái tính động (`Chưa mở` / `Đang mở` / `Đã nộp` / `Đã chấm` / `Quá hạn`).
- **FR-ASG-04**: Teacher xem danh sách nộp bài của từng bài được giao (ai đã nộp, nộp lúc nào, điểm, ai chưa nộp).

### Key Entities

- **Assignment (`assignments`)**: `id`, `org_id`, `class_id`, `exam_id`, `assigned_by`, `opens_at`, `due_at`, `duration_minutes`, `status` (`active` | `cancelled`).
- *(Chỉ đọc qua port của AttemptManagement — bảng `attempts` thuộc AttemptManagement theo API contract v1.1 §7.4; thứ tự tạo bảng giữa T-020 và T-027 cần Tech Lead chốt)*: **Attempt (`attempts`)** (`id`, `assignment_id`, `student_id`, `status`, `submitted_at`, `band`, `result_status`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `TC-012`, `TC-013`, `TC-014` trong `docs/planning/testing-and-quality.md` đều `Pass`.
- **SC-002**: Đề sau khi tạo Assignment đầu tiên bị khóa sửa nội dung/đáp án (`exams.locked_at IS NOT NULL`).
- **SC-003**: Độ phủ test module `assignment` đạt `>= 60%`.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-29 | Team (Spec Kit) | Khởi tạo và phê duyệt đặc tả `004-assignment` cho Sprint 1 (`FR-ASG-01..04`, `UC-05`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-004-01..05` cho 5 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-004-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.3 | 2027-01-01 | Quang | Áp dụng `CR-14` / `D-21`: tách `503 READING_CONFIG_UNAVAILABLE` khỏi `AC2-US-ASG-01` thành `AC3-US-ASG-01`; thêm `AC4-US-ASG-01` cho lớp đã lưu trữ. Hành vi không đổi. |
