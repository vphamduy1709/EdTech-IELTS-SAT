# Feature Specification: Nền kỹ năng và file riêng tư

**Feature Branch**: `feat/010-skill-media-foundation`
**Created**: 2026-12-27
**Status**: Approved by PO (CR-10, 2026-12-27)
**Input**: Sprint 3 (mới): T-057, T-058, T-059 MUST.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Thêm kỹ năng mà không ảnh hưởng Reading và Writing (Priority: P1, MUST)

Mỗi kỹ năng có một bộ xử lý riêng. Kỹ năng chưa bật hoặc không nhận ra thì bị từ chối, không rơi vào nhánh Reading hay Writing.

**Independent Test**: Chạy lại toàn bộ test Reading và Writing, rồi gọi API với một kỹ năng chưa bật.

**Acceptance Scenarios**:

1. **Given** đề Reading và Writing đang có, **When** triển khai bản mới, **Then** soạn, giao, làm và chấm cho kết quả như cũ.
2. **Given** cờ `FEATURE_LISTENING` tắt, **When** Teacher tạo đề Listening, **Then** server trả `404 FEATURE_DISABLED` sau khi xác thực, không xử lý nhầm thành Reading.
3. **Given** cờ `FEATURE_SPEAKING` tắt, **When** Teacher tạo đề Speaking, **Then** server trả `404 FEATURE_DISABLED` theo cùng cách.

### User Story 2 - Lưu và mở file riêng tư (Priority: P1, MUST)

Teacher tải audio hoặc hình cho đề. Trình duyệt tải thẳng lên kho file bằng link có hạn, server kiểm tra lại file thật rồi mới cho gắn vào đề.

**Quy tắc**: BR-MED-01, 02; BR-EXM-09, 12

**Independent Test**: Tải một file, mở bằng tài khoản có quyền, tài khoản không có quyền và bằng link đã hết hạn.

**Acceptance Scenarios**:

1. **Given** file hợp lệ, **When** tải lên và xác nhận, **Then** file ở trạng thái sẵn sàng và gắn đúng chủ sở hữu.
2. **Given** người ngoài lớp, **When** xin link, **Then** nhận 404 và không biết file có tồn tại.
3. **Given** file tải lên nhưng không xác nhận, **When** qua 24 giờ, **Then** file được dọn.

### User Story 3 - Hiện đề bài và nhãn đáp án (Priority: P1, MUST)

**US-GRD-09 – Hiện đủ ngữ cảnh khi chấm và xem lại.** Là một Teacher / Student, tôi muốn thấy đề bài cạnh bài làm và thấy đáp án bằng nhãn A, B, C, để *không phải mở lại đề để đối chiếu*.

**Independent Test**: Mở màn chấm một bài Writing và màn xem lại một câu trắc nghiệm với dữ liệu thật từ API.

**Acceptance Scenarios**:

1. **Given** Teacher mở bài Writing, **Then** đề bài và số từ tối thiểu hiện cùng bài làm.
2. **Given** đã qua mốc mở đáp án, **When** Student xem câu Multiple Choice, **Then** câu trả lời và đáp án hiện dạng “B. nội dung lựa chọn”, không hiện mã nội bộ.

### Edge Cases

- File đổi đuôi (PDF đặt tên `.mp3`): bước xác nhận đọc loại file thật và từ chối.
- Xác nhận khi file chưa tới kho: trả lỗi rõ ràng, cho xác nhận lại.
- Teacher thay file khi đề còn nháp: file cũ không còn được đề nào dùng thì được dọn.
- Máy cá nhân và CI không có kho file thật: dùng kho giả sau `StoragePort`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-GRD-06** (MUST): Sau deadline + 30 giây, Student xem đáp án từng câu; câu Multiple Choice hiện nhãn A, B, C kèm nội dung lựa chọn, không hiện mã nội bộ. (`BR-GRD-02`)
- **FR-GRD-12** (MUST): Màn hình chấm Writing hiện đề bài và số từ tối thiểu cạnh bài làm. (`BR-GRD-03`)
- **FR-EXM-08** (MUST): Teacher tải audio lên, thấy tiến độ, thời lượng, nghe thử và thay file khi đề chưa giao. File sai loại hoặc quá dung lượng bị từ chối. (`BR-EXM-09, BR-MED-01`)
- **FR-AUTH-03** (MUST): Mọi yêu cầu xin link, xác nhận file và mở file đều kiểm tra vai trò và quyền sở hữu tại server.
- **NFR-SEC-05** (MUST): Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền.
- **NFR-SEC-06** (MUST): Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu.

Phần này đưa vào khung lưu file dùng chung cho FR-EXM-08; giao diện tải audio thuộc spec 011.

### Key Entities

- **MediaFile**: file audio, hình hoặc bản ghi; loại, dung lượng, thời lượng, trạng thái và chủ sở hữu.
- **Exam**: có thêm kỹ năng Listening và Speaking.

Hợp đồng: [API contract v1.2](../../docs/architecture/Overall%20Design/API%20contract/03-api-contract-v1.2.md). Dữ liệu: [Database Design mục 12](../../docs/architecture/database-design.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% test Reading và Writing hiện có vẫn đạt.
- **SC-002**: 0 file mở được khi thiếu quyền hoặc link hết hạn.
- **SC-003**: 0 mã nội bộ xuất hiện trên màn kết quả.

## Assumptions

- Kho file là Supabase Storage chế độ riêng tư (ADR-11). Khóa có toàn quyền chỉ đặt trên Railway.
- T-059 làm sau T-055 và T-057.
