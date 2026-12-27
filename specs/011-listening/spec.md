# Feature Specification: Listening

**Feature Branch**: `feat/011-listening`
**Created**: 2026-12-27
**Status**: Approved by PO (CR-10, 2026-12-27)
**Input**: Sprint 3 (mới): T-061 đến T-065 MUST.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Soạn và giao bài Listening (Priority: P1, MUST)

**US-EXM-07 – Soạn đề Listening có audio.** Là một Teacher, tôi muốn tạo đề Listening gồm 1–4 part, mỗi part có một file audio và các nhóm câu hỏi, để *giao bài nghe cho lớp mà không phải gửi file qua Zalo*.

**US-ASG-05 – Giao bài cho cả 4 kỹ năng.** Là một Teacher, tôi muốn giao đề Listening và Speaking giống như Reading và Writing, để *quản lý mọi bài tập ở một chỗ*.

**Quy tắc**: BR-EXM-08, 09, 11, BR-MED-01 | NFR-SEC-05, 06; BR-ASG-09, 10

**Independent Test**: Tạo đề 4 part 40 câu, xuất bản và giao cho lớp.

**Acceptance Scenarios**:

1. (Tải audio hợp lệ) **Given** Teacher đang soạn part 1, **When** tải lên file MP3 dài 7 phút, 4 MB, **Then** hệ thống lưu file, hiện thời lượng và cho nghe thử.
2. (File không hợp lệ) **Given** Teacher đang soạn part 1, **When** tải lên file PDF hoặc file lớn hơn 50 MB, **Then** hệ thống từ chối, báo lỗi tại ô audio và giữ nguyên nội dung đã nhập.
3. (Thiếu audio) **Given** đề có 2 part và part 2 chưa có audio, **When** Teacher bấm Xuất bản, **Then** đề vẫn ở Nháp và part 2 được đánh dấu lỗi.
4. (Gợi ý thời lượng) **Given** đề Listening có tổng audio 30 phút, **When** Teacher mở form giao bài, **Then** thời lượng được điền sẵn 33 phút và không nhận giá trị nhỏ hơn 33.
5. (Trạng thái) **Given** Student đã nộp bài Listening và bài Speaking, **When** Student mở danh sách bài, **Then** bài Listening là Đã chấm, bài Speaking là Đã nộp cho tới khi Teacher công bố điểm.

### User Story 2 - Làm bài nghe (Priority: P1, MUST)

**US-TAKE-09 – Thử loa và tải trước audio.** Là một Student, tôi muốn thử loa trước khi vào bài và nghe audio đã tải sẵn, để *bài nghe không bị ngắt khi mạng yếu*.

**US-TAKE-10 – Nghe đúng một lần.** Là một Student, tôi muốn audio chạy như phòng thi thật, không tua và không nghe lại, để *quen với áp lực thời gian khi thi*.

**Quy tắc**: BR-TAKE-08 | NFR-REL-05, NFR-PERF-05; BR-TAKE-09, 10

**Independent Test**: Làm đề 4 part, ngắt mạng ở part 2 và tải lại trang ở part 3 khi có mạng.

**Acceptance Scenarios**:

1. **Given** Student ở màn chuẩn bị, **When** bấm Thử loa, **Then** một đoạn âm thanh mẫu được phát và lượt làm bài chưa bắt đầu.
2. **Given** audio đã tải xong, **When** mất mạng giữa part 2, **Then** audio vẫn phát tiếp và câu trả lời được lưu trên máy.
3. **Given** part 1 đã phát xong, **When** Student quay lại part 1, **Then** Student sửa được câu trả lời nhưng không phát lại được audio.
4. **Given** part 2 đã phát đến phút thứ 3, **When** Student tải lại trang, **Then** audio tiếp tục từ khoảng phút thứ 3 (lệch tối đa 5 giây), không phát lại từ đầu.

### User Story 3 - Nhận điểm và xem lại (Priority: P1, MUST)

**US-GRD-06 – Nhận kết quả Listening và xem lại.** Là một Student, tôi muốn biết band Listening ngay khi nộp và xem đáp án kèm transcript sau hạn, để *hiểu mình nghe sai ở đâu*.

**Quy tắc**: BR-GRD-07, 08 | NFR-SEC-02

**Independent Test**: Nộp bài có số câu đúng biết trước, kiểm tra dữ liệu trả về trước và sau mốc mở đáp án.

**Acceptance Scenarios**:

1. **Given** đề 40 câu, **When** Student nộp với 30 câu đúng, **Then** Student thấy 30/40 và band 7.0.
2. **Given** chưa qua deadline + 30 giây, **When** Student mở kết quả, **Then** không có đáp án và transcript, kể cả trong dữ liệu trả về.

### Edge Cases

- Hết giờ khi audio đang phát: audio dừng và bài tự nộp.
- Mở cùng bài ở tab thứ hai: tab mới tiếp tục từ vị trí đã ghi nhận, tab cũ dừng phát.
- Trình duyệt chặn tự phát: Student bấm nút Bắt đầu nghe để phát part đầu tiên.
- Tải audio thất bại: hiện nút Thử lại, lượt nghe chưa bị tính.
- Tải lại trang khi mất mạng hoàn toàn: trang chỉ mở lại được khi có mạng, giống giới hạn đã ghi trong ADR của T-023.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-EXM-07** (MUST): Teacher tạo đề Listening gồm 1–4 part. Mỗi part có audio, transcript tùy chọn và các nhóm câu hỏi có hướng dẫn, dùng dạng Multiple Choice và Điền từ. (`BR-EXM-08`)
- **FR-EXM-08** (MUST): Teacher tải audio lên, thấy tiến độ, thời lượng, nghe thử và thay file khi đề chưa giao. File sai loại hoặc quá dung lượng bị từ chối. (`BR-EXM-09, BR-MED-01`)
- **FR-EXM-10** (MUST): Hệ thống kiểm tra điều kiện xuất bản và khóa nội dung sau khi giao cho đề Listening và Speaking, như FR-EXM-04. (`BR-EXM-07, 11`)
- **FR-ASG-05** (MUST): Teacher giao đề của cả 4 kỹ năng. Với Listening và Speaking, hệ thống điền sẵn thời lượng tối thiểu, chặn giá trị nhỏ hơn và hiện đúng 5 trạng thái cho Student. (`BR-ASG-01, 09, 10, 11`)
- **FR-TAKE-11** (MUST): Phòng thi Listening có thử loa, tải trước audio, câu hỏi theo part, thanh điều hướng câu, đánh dấu xem lại và đồng hồ. (`BR-TAKE-01, 08`)
- **FR-TAKE-12** (MUST): Audio phát đúng một lần, không tua, không phát lại. Tải lại trang thì nghe tiếp từ vị trí đã ghi nhận. (`BR-TAKE-09, 10`)
- **FR-GRD-08** (MUST): Bài Listening được chấm tự động khi nộp và quy đổi band theo bảng Listening. (`BR-GRD-07`)
- **FR-GRD-09** (MUST): Sau deadline + 30 giây, Student xem đáp án từng câu, transcript và nghe lại audio. (`BR-GRD-02, 08`)
- **NFR-REL-05** (MUST): Sau khi audio đã tải xong, mất mạng không làm gián đoạn việc nghe và trả lời.
- **NFR-SEC-02** (MUST): Transcript, đáp án và đúng/sai từng câu không có trong dữ liệu trả về cho Student trước deadline + 30 giây.
- **NFR-PERF-05** (SHOULD): Audio của đề Listening 30 phút tải xong trong 20 giây với mạng 10 Mbps.

### Key Entities

- **Listening part**: một `exam_sections` có audio và transcript.
- **AttemptPlayback**: vị trí xa nhất đã nghe của từng part trong một lượt làm.
- **BandScale**: bảng Listening 40 câu.

Hợp đồng: [API contract v1.2](../../docs/architecture/Overall%20Design/API%20contract/03-api-contract-v1.2.md). Dữ liệu: [Database Design mục 12](../../docs/architecture/database-design.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Không có cách nào trên giao diện để nghe lại một đoạn trước hạn nộp, trừ tối đa 5 giây sau khi tải lại trang.
- **SC-002**: 100% bài mẫu cho đúng số câu và band.
- **SC-003**: 0 transcript hoặc đáp án trong dữ liệu trả về trước deadline + 30 giây.

## Assumptions

- Phụ thuộc phòng thi thật ở spec 007 (nhánh `feat/T-028-autosave-ui`) và kho file ở spec 010.
- **Chưa chốt:** band cho bài đúng 0–10 câu (BR-GRD-07). PO cần cung cấp trước T-063. Cho tới khi có bảng khác, chỉ giao được đề 40 câu.
- **Giới hạn đã biết:** học sinh rành kỹ thuật vẫn có thể lấy file audio từ trình duyệt. Quy tắc nghe một lần phù hợp cho bài tập, không phải cho kỳ thi có giám sát.
