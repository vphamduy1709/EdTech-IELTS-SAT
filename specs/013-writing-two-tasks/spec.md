# Feature Specification: Writing hai task

**Feature Branch**: `feat/013-writing-two-tasks`
**Created**: 2026-12-27
**Status**: Approved by PO (CR-10, 2026-12-27)
**Input**: Sprint 3 (mới): T-074, T-075 MUST.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Soạn và làm đề có Task 1 (Priority: P1, MUST)

**US-EXM-09 – Soạn đề Writing có Task 1 và Task 2.** Là một Teacher, tôi muốn soạn đề Writing có Task 1 kèm hình và Task 2, để *học sinh luyện trọn bài Writing 60 phút*.

**Quy tắc**: BR-EXM-12

**Independent Test**: Tạo đề có Task 1 kèm hình và Task 2, xuất bản và giao; thử xuất bản khi thiếu hình. Viết cả hai task, chuyển qua lại, ngắt mạng rồi tải lại trang khi có mạng; nội dung và số từ từng task còn nguyên.

**Acceptance Scenarios**:

1. **Given** đề có Task 1 kèm hình PNG và Task 2, **When** Student làm bài, **Then** Student chuyển qua lại giữa hai task, mỗi task có ô soạn thảo và bộ đếm từ riêng.
2. (Thiếu hình) **Given** Task 1 chưa có hình, **When** Teacher bấm Xuất bản, **Then** đề vẫn ở Nháp và Task 1 được đánh dấu lỗi.
3. (Đề cũ) **Given** đề chỉ có Task 2 đã giao trước đây, **When** bản mới được triển khai, **Then** Student làm và Teacher chấm như trước.

### User Story 2 - Chấm và công bố (Priority: P1, MUST)

**US-GRD-10 – Chấm Writing hai task.** Là một Teacher, tôi muốn chấm riêng Task 1 và Task 2 rồi để hệ thống tính band chung, để *không phải tự tính trọng số*.

**Independent Test**: Chấm Task 1 trung bình 6.0 và Task 2 trung bình 7.0, công bố và kiểm tra band 6.5.

**Acceptance Scenarios**:

1. **Given** Task 1 có trung bình 6.0 và Task 2 có trung bình 7.0, **When** Teacher công bố, **Then** band chung là 6.5.
2. (Thiếu điểm một task) **Given** Teacher mới chấm Task 2, **When** bấm Công bố, **Then** hệ thống chặn và chỉ rõ Task 1 còn thiếu tiêu chí.

### Edge Cases

- Bỏ trống một task: vẫn nộp được, hộp thoại cảnh báo; Teacher vẫn phải chấm đủ hai task.
- Hình không tải được trong phòng thi: hiện nút Thử lại, phần viết không bị ảnh hưởng.
- Viết dưới 150 từ ở Task 1: cảnh báo, không chặn nộp, giống Task 2.
- Đề chỉ có Task 2 đã giao trước đây: làm và chấm như cũ.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-EXM-11** (MUST): Teacher tạo đề Writing gồm Task 1 có hình, Task 2 hoặc cả hai. (`BR-EXM-12`)
- **FR-TAKE-16** (MUST): Phòng thi Writing cho chuyển qua lại giữa Task 1 và Task 2, mỗi task có bộ đếm từ riêng. (`BR-EXM-12`)
- **FR-GRD-13** (MUST): Teacher chấm riêng Task 1 và Task 2, hệ thống tính band chung có trọng số. (`BR-GRD-12`)
- **NFR-SEC-05** (MUST): Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền.
- **NFR-SEC-06** (MUST): Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu.

### Key Entities

- **Writing task**: một `exam_sections` và một câu tự luận; Task 1 có hình.
- **Grade**: mỗi task một bản chấm; band chung tính từ điểm từng tiêu chí, không từ band đã làm tròn.

Hợp đồng: [API contract v1.2](../../docs/architecture/Overall%20Design/API%20contract/03-api-contract-v1.2.md). Dữ liệu: [Database Design mục 12](../../docs/architecture/database-design.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% ví dụ tính band có trọng số cho kết quả đúng.
- **SC-002**: Không mất nội dung task nào trong test mất mạng và tải lại trang.
- **SC-003**: 100% test Writing hiện có vẫn đạt.

## Assumptions

- T-059 phải xong trước vì Task 1 cần lưu hình.
- Gợi ý AI vẫn chỉ hỗ trợ Task 2 trong sprint này.
