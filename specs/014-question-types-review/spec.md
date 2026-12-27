# Feature Specification: Dạng câu mới và xem lại có giải thích

**Feature Branch**: `feat/014-question-types-review`
**Created**: 2026-12-27
**Status**: Approved as SHOULD (CR-10, 2026-12-27), bản rút gọn. Viết đầy đủ khi PO kéo vào sprint
**Input**: Sprint 3 (mới), hàng đợi SHOULD: T-052, T-076 đến T-080.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Thêm dạng câu (Priority: P2, SHOULD)

**US-EXM-10 – Thêm dạng câu cho Reading và Listening.** Là một Teacher, tôi muốn dùng các dạng matching, chọn nhiều đáp án và gắn nhãn hình, để *đề luyện tập sát với đề thi thật*.

**Quy tắc**: BR-EXM-13

**Independent Test**: Đề có đủ dạng mới, so từng điểm với đáp án biết trước.

**Acceptance Scenarios**:

1. **Given** nhóm câu “Choose TWO letters” có 5 lựa chọn, **When** Student chọn đúng 1 trong 2 đáp án, **Then** Student được 1 điểm.
2. **Given** đề cũ chỉ có 3 dạng câu ban đầu, **When** dạng mới được bật, **Then** đề cũ hiển thị và chấm như trước.

### User Story 2 - Xem lại kèm giải thích (Priority: P2, SHOULD)

**US-GRD-11 – Xem lại bài kèm đề và giải thích.** Là một Student, tôi muốn xem lại câu hỏi, đoạn văn và lời giải thích cạnh đáp án, để *tự học từ câu sai*.

**Independent Test**: Mở màn xem lại trước và sau mốc mở đáp án.

**Acceptance Scenarios**:

1. **Given** đã qua deadline + 30 giây, **When** Student chọn câu 7, **Then** màn hình hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích nếu Teacher đã nhập.

### Edge Cases

- Chọn quá số lượng: giao diện chặn và server từ chối.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-EXM-06** (SHOULD): Hỗ trợ Matching Headings; thêm dạng mới không làm thay đổi các dạng đã có. (`BR-EXM-13`)
- **FR-EXM-12** (SHOULD): Hỗ trợ dạng Matching Information và Matching Features. (`BR-EXM-13`)
- **FR-EXM-13** (SHOULD): Hỗ trợ dạng Multiple Choice nhiều đáp án, kèm bảng band cho các đề có số câu khác 13 và 40. (`BR-EXM-13, BR-GRD-01`)
- **FR-EXM-14** (SHOULD): Hỗ trợ dạng gắn nhãn bản đồ, sơ đồ trên hình. (`BR-EXM-13`)
- **FR-GRD-14** (SHOULD): Màn xem lại hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích. (`BR-GRD-02`)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% câu mẫu của mỗi dạng mới được chấm đúng (TC-062, TC-063).
- **SC-002**: Kết quả của đề cũ không đổi sau khi bật dạng mới.
- **SC-003**: 0 giải thích xuất hiện trong dữ liệu trả về trước deadline + 30 giây (TC-065).

## Assumptions

- Điều kiện kéo vào sprint: PO đã xác nhận bảng band cho từng số câu.
