# Feature Specification: Speaking

**Feature Branch**: `feat/012-speaking`
**Created**: 2026-12-27
**Status**: Approved by PO (CR-10, 2026-12-27)
**Input**: Sprint 3 (mới): T-060, T-066 đến T-072 MUST.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Soạn và giao bài Speaking (Priority: P1, MUST)

**US-EXM-08 – Soạn đề Speaking 3 part.** Là một Teacher, tôi muốn soạn câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, để *học sinh luyện nói theo đúng cấu trúc bài thi*.

**US-ASG-05 – Giao bài cho cả 4 kỹ năng.** Là một Teacher, tôi muốn giao đề Listening và Speaking giống như Reading và Writing, để *quản lý mọi bài tập ở một chỗ*.

**Quy tắc**: BR-EXM-10, 11; BR-ASG-09, 10

**Independent Test**: Tạo đề đủ 3 part, xuất bản và giao.

**Acceptance Scenarios**:

1. (Soạn đủ 3 part) **Given** Teacher tạo đề Speaking, **When** nhập 8 câu Part 1, một thẻ đề có 4 gợi ý và 5 câu Part 3, **Then** hệ thống hiện tổng thời gian làm bài tối thiểu là 14 phút và cho xuất bản.
2. (Thiếu nội dung) **Given** thẻ đề Part 2 chưa có chủ đề, **When** Teacher bấm Xuất bản, **Then** đề vẫn ở Nháp và Part 2 được đánh dấu lỗi.
3. (Gợi ý thời lượng) **Given** đề Speaking có tổng thời gian chuẩn bị và trả lời 14 phút, **When** Teacher mở form giao bài, **Then** thời lượng được điền sẵn 14 phút và không nhận giá trị nhỏ hơn 14 (BR-ASG-09).
4. (Trạng thái) **Given** Student đã nộp bài Listening và bài Speaking, **When** Student mở danh sách bài, **Then** bài Listening là Đã chấm, bài Speaking là Đã nộp cho tới khi Teacher công bố điểm.

### User Story 2 - Thu âm và nộp (Priority: P1, MUST)

**US-TAKE-11 – Kiểm tra micro trước khi nói.** Là một Student, tôi muốn thử micro và nghe lại giọng mình trước khi bắt đầu, để *không nộp phải bản ghi im lặng*.

**US-TAKE-12 – Thu âm bài nói theo từng phần.** Là một Student, tôi muốn thấy từng câu hỏi, có thời gian chuẩn bị và thu âm câu trả lời, để *luyện nói đúng nhịp của bài thi*.

**US-TAKE-13 – Không mất bản ghi khi mất mạng.** Là một Student, tôi muốn bản ghi được giữ trên máy và tự gửi khi có mạng, để *không phải nói lại từ đầu*.

**Quy tắc**: BR-TAKE-11, BR-MED-03 | NFR-USA-03; BR-TAKE-12; BR-TAKE-13, 14 | NFR-REL-04, NFR-TIME-03

**Independent Test**: Thu đủ 3 part, ngắt mạng ở Part 2, có mạng lại rồi nộp; server có đủ bản ghi.

**Acceptance Scenarios**:

1. (Từ chối quyền micro) **Given** Student từ chối quyền micro, **When** ở màn chuẩn bị, **Then** nút Bắt đầu bị khóa, màn hình hướng dẫn cách bật micro và lượt làm bài chưa được tạo.
2. (Đồng ý lưu bản ghi) **Given** micro hoạt động, **When** Student chưa đánh dấu đã đọc thông báo về bản ghi giọng nói, **Then** nút Bắt đầu vẫn bị khóa.
3. **Given** Student vào Part 2, **When** thẻ đề hiện ra, **Then** đồng hồ chuẩn bị đếm 60 giây, sau đó hệ thống thu âm tối đa 120 giây.
4. **Given** Student nói xong sớm, **When** bấm Xong câu này, **Then** bản ghi được lưu và hệ thống sang câu kế tiếp, không cho thu lại.
5. **Given** Student đang offline và đã thu 3 câu, **When** có mạng trở lại, **Then** cả 3 bản ghi được gửi lên và màn hình hiện Đã gửi cho từng câu.
6. **Given** bài đã hết giờ và còn 1 bản ghi đang gửi, **When** file tới server trong 15 phút sau giờ kết thúc, **Then** bản ghi được tính vào bài nộp.

### User Story 3 - Chấm và công bố (Priority: P1, MUST)

**US-GRD-07 – Nghe và chấm Speaking.** Là một Teacher, tôi muốn nghe từng câu trả lời cạnh câu hỏi và chấm FC, LR, GRA, P, để *chấm Speaking không cần hẹn gọi từng học sinh*.

**US-GRD-08 – Xem điểm Speaking sau khi công bố.** Là một Student, tôi muốn xem điểm, nhận xét và nghe lại bài nói của mình, để *biết cần sửa gì ở lần sau*.

**Quy tắc**: BR-GRD-09, 10, 11; BR-GRD-10, 11

**Independent Test**: Lưu nháp, kiểm tra Student chưa thấy điểm; công bố rồi kiểm tra band.

**Acceptance Scenarios**:

1. **Given** Student đã nộp đủ 3 part, **When** Teacher mở bài, **Then** câu hỏi và trình phát nằm bên trái, form 4 tiêu chí nằm bên phải, và Teacher nghe lại được nhiều lần.
2. **Given** thiếu bản ghi câu 4, **When** Teacher mở bài, **Then** câu 4 hiện Không có bản ghi, các câu khác vẫn nghe và chấm được.
3. **Given** Teacher lưu nháp FC 6.5, LR 6.5, GRA 6, P 6, **When** Student mở bài, **Then** Student chỉ thấy Đã nộp.
4. **When** Teacher bấm Công bố, **Then** Student thấy 4 điểm, nhận xét, band 6.5 và nghe lại được bản ghi.

### Edge Cases

- Rút micro khi đang thu: phần đã thu được giữ, màn hình báo lỗi và cho thu tiếp trong thời gian còn lại của câu.
- Đổi máy giữa bài: bản ghi đã gửi có trên máy mới; bản chưa gửi vẫn nằm trên máy cũ và màn hình nói rõ điều này.
- Máy hết bộ nhớ: báo ngay và gửi bản ghi trực tiếp nếu đang có mạng.
- Hết giờ khi đang nói: dừng thu, giữ phần đã thu và tự nộp.
- Gửi lại cùng một bản ghi: server giữ một bản duy nhất.
- Bản ghi im lặng: vẫn nhận, Teacher quyết định khi chấm.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-EXM-09** (MUST): Teacher tạo đề Speaking gồm câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, có xem trước tổng thời gian. (`BR-EXM-10`)
- **FR-EXM-10** (MUST): Hệ thống kiểm tra điều kiện xuất bản và khóa nội dung sau khi giao cho đề Listening và Speaking, như FR-EXM-04. (`BR-EXM-07, 11`)
- **FR-ASG-05** (MUST): Teacher giao đề của cả 4 kỹ năng. Với Listening và Speaking, hệ thống điền sẵn thời lượng tối thiểu, chặn giá trị nhỏ hơn và hiện đúng 5 trạng thái cho Student. (`BR-ASG-01, 09, 10, 11`)
- **FR-TAKE-13** (MUST): Trước bài Speaking, Student cấp quyền micro, thu thử, nghe lại và xác nhận thông báo về bản ghi. (`BR-TAKE-11, BR-MED-03`)
- **FR-TAKE-14** (MUST): Phòng thi Speaking hiện từng câu hỏi, đếm thời gian chuẩn bị và trả lời, tự thu và tự sang câu kế. (`BR-TAKE-12`)
- **FR-TAKE-15** (MUST): Bản ghi được lưu trên máy, tự gửi và gửi lại khi có mạng. Student thấy trạng thái từng bản ghi và số câu chưa có bản ghi khi nộp bài. (`BR-TAKE-13, 14, 15`)
- **FR-GRD-10** (MUST): Màn hình chấm Speaking chia đôi: câu hỏi và trình phát bên trái, form FC, LR, GRA, P bên phải. (`BR-GRD-09, BR-TAKE-15`)
- **FR-GRD-11** (MUST): Teacher lưu nháp hoặc công bố điểm Speaking. Student chỉ thấy điểm, nhận xét và band sau khi công bố. (`BR-GRD-10, 11`)
- **NFR-REL-04** (MUST): Bản ghi đang thu được lưu trên máy theo từng khúc tối đa 5 giây. Đóng tab hoặc tải lại trang làm mất nhiều nhất 5 giây cuối.
- **NFR-TIME-03** (MUST): Server nhận file bản ghi tối đa 15 phút sau giờ kết thúc, chỉ với bản ghi đã đăng ký trước giờ kết thúc + 30 giây.
- **NFR-SEC-05** (MUST): Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền.
- **NFR-SEC-06** (MUST): Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu.
- **NFR-USA-03** (MUST): Thu âm chạy trên Chrome, Edge và Firefox bản mới nhất. Trình duyệt không hỗ trợ được báo trước khi bắt đầu lượt làm.

### Key Entities

- **Speaking part**: một `exam_sections` với câu hỏi hoặc thẻ đề.
- **Recording**: một `media_files` gắn với câu trả lời; đăng ký trước, file đến sau.
- **Grade**: một bộ điểm FC, LR, GRA, P cho cả bài.

Hợp đồng: [API contract v1.2](../../docs/architecture/Overall%20Design/API%20contract/03-api-contract-v1.2.md). Dữ liệu: [Database Design mục 12](../../docs/architecture/database-design.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trong test mất mạng và tải lại trang, không mất bản ghi đã thu xong; bản đang thu mất tối đa 5 giây.
- **SC-002**: Thu và phát lại được trên cả 3 trình duyệt hỗ trợ.
- **SC-003**: Điểm nháp không xuất hiện trong dữ liệu trả về cho Student.

## Assumptions

- Phụ thuộc spec 010 và kết luận của T-060 về định dạng âm thanh. Nếu một trình duyệt không phát được bản ghi của trình duyệt khác, spec phải cập nhật trước khi làm T-068.
- Tự xóa bản ghi sau 90 ngày (NFR-SEC-07, T-081) là SHOULD, phải xong trước khi bản ghi đầu tiên hết hạn.
