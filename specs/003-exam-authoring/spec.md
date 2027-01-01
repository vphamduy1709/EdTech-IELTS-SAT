# Feature Specification: Exam Authoring — Reading & Writing Task 2 (F03)

**Feature Branch**: `003-exam-authoring`
**Created**: 2026-11-29
**Status**: Approved for Sprint 1
**Sprint Tasks**: `T-018` (EXM Backend — Quang), `T-019` (EXM Frontend — Quân), `T-024` (EXM Tests)
**Sources**: `docs/requirements/functional-requirements.md` (`FR-EXM-01..05`), `docs/requirements/business-rules.md` (`BR-EXM-01..07`), `docs/requirements/use-case-specification.md` (`UC-04`), `docs/architecture/database-design.md` (§6)

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-EXM-01, US-EXM-02, US-EXM-03) - Reading Exam Authoring with Dynamic Question Forms (Priority: P1)

Là một Teacher, tôi muốn soạn đề Reading gồm 1–3 passage, mỗi passage có các nhóm câu hỏi kèm hướng dẫn, và form nhập tự thay đổi theo 3 dạng câu hỏi (`Multiple Choice`, `True/False/Not Given` hoặc `Yes/No/Not Given`, `Điền từ`).

**Why this priority**: Không có đề thi hợp lệ thì không thể giao bài cho học sinh.

**Independent Test**: Tạo đề Reading 1 passage, thêm nhóm câu, thêm câu hỏi → chọn đổi dạng câu sang TFNG → form hiển thị ô nhận định, biến thể TFNG/YNNG và 3 nút đáp án; câu mới tiếp theo tự mặc định cùng dạng câu liền trước (`TC-008`).

**Acceptance Scenarios**:

1. **[AC1-US-EXM-01]** **Given** Teacher đang soạn đề Reading, **When** dán nội dung passage (1–3 passages), **Then** hệ thống giữ nguyên định dạng xuống dòng và chia đoạn (`BR-EXM-01`).
2. **[AC2-US-EXM-02]** **Given** Teacher thêm câu hỏi mới sau câu 5 dạng `TFNG`, **When** bấm Thêm câu, **Then** câu 6 mặc định chọn dạng `TFNG`; nếu đổi dạng câu đã có dữ liệu sang dạng khác thì hệ thống hỏi xác nhận trước khi xóa trường không tương thích (`BR-EXM-03`).
3. **[AC1-US-EXM-03]** **Given** Teacher thêm/xóa/đổi thứ tự câu hỏi hoặc nhóm câu trên đề chưa giao, **When** lưu đề, **Then** số thứ tự câu (`questions.number`) được đánh lại liên tục từ 1 đến hết đề (`FR-EXM-05`, `TC-011`).
4. **[AC1-US-EXM-02]** **Given** Teacher đang thêm câu hỏi, **When** chọn dạng True/False/Not Given, **Then** form chỉ còn ô nhận định, lựa chọn biến thể TFNG/YNNG và 3 nút đáp án; không còn ô nhập lựa chọn A–D (`FR-EXM-02`).
5. **[AC2-US-EXM-01]** **Given** đề Reading đã có 3 passage, **When** Teacher muốn thêm passage thứ 4, **Then** nút thêm passage bị khóa, server cũng từ chối đề quá 3 passage (`422`) và nội dung đã nhập giữ nguyên (`BR-EXM-01`).

**History (US1):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề; thêm kịch bản `AC1-US-EXM-02` (đã có trong `user-stories.md` nhưng spec chưa ghi).
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm kịch bản `AC2-US-EXM-01` (giới hạn 3 passage).

---

### User Story 2 (US-EXM-04) - Writing Task 2 Authoring (Priority: P1)

Là một Teacher, tôi muốn tạo đề Writing Task 2 với đề bài và số từ tối thiểu (mặc định 250 từ) để giao bài viết cho học sinh.

**Why this priority**: Writing Task 2 là một trong hai kỹ năng cốt lõi của MVP.

**Independent Test**: Tạo đề Writing Task 2 bỏ trống ô số từ tối thiểu → hệ thống tự gán `min_words = 250` (`TC-009`).

**Acceptance Scenarios**:

1. **[AC1-US-EXM-04]** **Given** Teacher chọn tạo đề Writing, **When** không nhập số từ tối thiểu, **Then** hệ thống gán mặc định `250` (`FR-EXM-03`).
2. **[AC3-US-EXM-04]** **Given** Teacher đang soạn đề Writing, **When** nhập số từ tối thiểu bằng 0 hoặc không phải số nguyên dương rồi lưu, **Then** không lưu và báo lỗi tại ô số từ tối thiểu (server trả `422`).

**History (US2):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm kịch bản `AC3-US-EXM-04` (số từ tối thiểu không hợp lệ).

---

### User Story 3 (US-EXM-04, US-EXM-05) - Draft, Publish Guard & Lock After Assignment (Priority: P1)

Là một Teacher, tôi có thể lưu Nháp bất kỳ lúc nào; nhưng chỉ xuất bản được khi mọi câu đã đủ trường bắt buộc và có đáp án, và đề đã giao thì bị khóa nội dung/đáp án.

**Why this priority**: Đảm bảo đề thi không bao giờ bị lỗi thiếu đáp án khi học sinh làm bài (`FR-EXM-04`, DoD Sprint 1).

**Independent Test**: Thử xuất bản đề Reading có câu 9 chưa có đáp án → bị chặn, giữ nguyên `draft`, đánh dấu câu 9 và cuộn tới câu 9; bổ sung đáp án → xuất bản thành công; sau khi giao bài → không sửa được nội dung/đáp án (`TC-010`).

**Acceptance Scenarios**:

1. **[AC1-US-EXM-05]** **Given** đề Reading còn câu thiếu trường bắt buộc hoặc thiếu đáp án trong `question_keys`, **When** Teacher bấm Xuất bản (`POST /api/v1/exams/{examId}/publish`), **Then** server từ chối (`422 EXAM_INVALID`, `details[].path` trỏ tới câu lỗi), đề giữ trạng thái `draft`, giao diện đánh dấu câu lỗi và cuộn tới câu lỗi đầu tiên (`BR-EXM-06`).
2. **[AC2-US-EXM-04]** **Given** đề Writing có đề bài rỗng, **When** bấm Xuất bản, **Then** bị từ chối và giữ `draft`.
3. **[AC3-US-EXM-05]** **Given** đề đã được giao (`exams.locked_at IS NOT NULL`), **When** Teacher gửi yêu cầu sửa nội dung/câu hỏi/đáp án, **Then** server từ chối (`409 EXAM_LOCKED`); chỉ cho phép sửa tiêu đề (`PATCH /api/v1/exams/{examId}/title`) (`BR-EXM-07`).
4. **[AC2-US-EXM-05]** **Given** đề còn thiếu đề bài, câu hỏi hoặc đáp án, **When** Teacher lưu nháp, **Then** server lưu thành công, đề giữ `draft` và đáp án đã xóa không còn trong dữ liệu (`FR-EXM-04`).
5. **[AC4-US-EXM-05]** **Given** đề đủ nội dung, câu hỏi và đáp án bắt buộc, **When** Teacher bấm Xuất bản, **Then** đề chuyển `status='published'`, `published_at=now()` và giao được cho lớp (`FR-EXM-04`).
6. **[AC5-US-EXM-05]** **Given** đề `published` và chưa giao (`locked_at IS NULL`), **When** Teacher lưu nội dung mới và đồng ý ở hộp thoại xác nhận, **Then** server lưu nội dung mới và đề quay về `draft`; không đồng ý thì đề giữ nguyên `published`.

**History (US3):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề; thêm kịch bản `AC2-US-EXM-05` (đã có trong `user-stories.md` nhưng spec chưa ghi).
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm kịch bản `AC4-US-EXM-05` (xuất bản thành công) và `AC5-US-EXM-05` (sửa đề đã xuất bản, chưa giao).

---

### Edge Cases

- Đáp án tách riêng vào bảng `question_keys` (1–1 với `questions`) để API phía Student không bao giờ vô tình lộ đáp án (`BR-TAKE-07`).
- Đề Reading dạng `gap_fill`: chấp nhận nhiều đáp án đúng (`accepted: string[]`), so khớp không phân biệt hoa/thường và có `max_words`.
- Khi xuất bản, mỗi câu `gap_fill` có đúng một chỗ trống (`___` trong câu hoặc `{{q:<questionId>}}` trong nội dung chung của nhóm) và không đáp án nào vượt `max_words` (đáp án như vậy luôn bị chấm sai, `BR-GRD-01`).
- Lưu nội dung đề đã xuất bản nhưng chưa giao đưa đề về `draft`; phải xuất bản lại trước khi giao.
- `FR-EXM-06` (`matching_heading`) là `SHOULD`, **chưa triển khai trong Sprint 1** (nhưng cấu trúc `content` JSONB đã sẵn sàng để mở rộng).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-EXM-01**: Tạo đề Reading gồm 1–3 passages, mỗi passage có tiêu đề, nội dung (giữ xuống dòng/chia đoạn) và các nhóm câu có đoạn hướng dẫn.
- **FR-EXM-02**: Form nhập thay đổi theo 3 dạng câu (`mcq_single` 2–6 lựa chọn, `tfng` với biến thể TFNG/YNNG, `gap_fill` có chỗ trống `___` và `max_words`); câu mới lấy dạng của câu liền trước.
- **FR-EXM-03**: Tạo đề Writing Task 2 gồm đề bài và số từ tối thiểu (mặc định 250).
- **FR-EXM-04**: Trạng thái `draft` / `published`; chỉ xuất bản khi mọi câu đủ trường và có đáp án; khóa nội dung/đáp án khi đề đã giao (chỉ sửa được tiêu đề).
- **FR-EXM-05**: Thêm, xóa, đổi thứ tự câu và nhóm câu; đánh số thứ tự câu liên tục toàn đề.

### Key Entities

- **Exam (`exams`)**: `id`, `org_id`, `owner_id`, `title`, `skill` (`reading` | `writing`), `status` (`draft` | `published`), `band_scale_id`, `published_at`, `locked_at`, `deleted_at`.
- **ExamSection (`exam_sections`)**: `id`, `exam_id`, `kind` (`reading_passage` | `writing_task`), `position`, `title`, `body`, `settings`.
- **QuestionGroup (`question_groups`)**: `id`, `section_id`, `position`, `instructions`, `shared_content`.
- **Question (`questions`)**: `id`, `exam_id`, `group_id`, `position`, `number`, `type`, `content` (JSONB), `points`.
- **QuestionKey (`question_keys`)**: `question_id` (PK/FK), `answer` (JSONB), `explanation`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `TC-008`, `TC-009`, `TC-010`, `TC-011` trong `docs/planning/testing-and-quality.md` đều `Pass`.
- **SC-002**: 2 kịch bản nghiệm thu `UC-04` (form đổi theo dạng câu + chặn xuất bản đề thiếu đáp án) đạt 100%.
- **SC-003**: Độ phủ test module `exam` đạt `>= 60%`.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-29 | Team (Spec Kit) | Khởi tạo và phê duyệt đặc tả `003-exam-authoring` cho Sprint 1 (`FR-EXM-01..05`, `UC-04`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-003-01..07` cho 7 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-003-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.3 | 2027-01-01 | Quang | Áp dụng `CR-14` / `D-21`: thêm kịch bản `AC2-US-EXM-01`, `AC3-US-EXM-04`, `AC4-US-EXM-05`, `AC5-US-EXM-05`. Hành vi không đổi. |
