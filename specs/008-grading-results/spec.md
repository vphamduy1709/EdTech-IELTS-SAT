# Feature Specification: Cluster C — Grading & Results

**Feature Branch**: `feat/008-grading-results`
**Created**: 2026-12-07
**Status**: Draft for PO review
**Input**: Sprint 2 Cluster C: T-030, T-031, T-033, T-034, T-037 MUST; T-040 SHOULD.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reading được chấm khi nộp (Priority: P1, MUST)

Học sinh nộp Reading và nhận tổng số câu đúng cùng band từ bảng quy đổi đúng số câu của đề. Đây là kết quả tổng hợp, chưa phải phần xem đáp án.

**Independent Test**: Nộp một bài có đáp án đã biết; đối chiếu điểm thô và band với bảng đã cấu hình, kể cả câu bỏ trống và đề không đủ 40 câu.

**Acceptance Scenarios**:

1. **[AC-008-01]** **Given** bài Reading đã nộp và bảng quy đổi hợp lệ cho đúng tổng số câu, **When** chấm, **Then** lưu một kết quả ổn định gồm số đúng, tổng câu và band.
2. **[AC-008-02]** **Given** câu Multiple Choice, TFNG/YNNG, điền từ và câu bỏ trống, **When** chấm, **Then** đối chiếu từng dạng theo BR-GRD-01; câu bỏ trống sai.
3. **[AC-008-03]** **Given** cùng bài được yêu cầu nộp lại hoặc tự đóng đồng thời, **When** kết quả đã có, **Then** không chấm hai lần hoặc thay đổi kết quả đã lưu.

### User Story 2 - Xem kết quả và đáp án an toàn (Priority: P1, MUST)

Học sinh xem điểm Reading ngay sau nộp, rồi xem đáp án từng câu khi đã qua deadline của Assignment cộng 30 giây. Học sinh Writing chỉ thấy điểm và nhận xét sau khi giáo viên công bố.

**Independent Test**: Gọi trực tiếp dữ liệu kết quả trước, đúng tại và sau mốc mở đáp án bằng tài khoản sở hữu và tài khoản khác; xem hai trạng thái của `hs-ket-qua`.

**Acceptance Scenarios**:

1. **[AC-008-04]** **Given** Reading đã nộp và giờ server chưa vượt `assignment.deadline + 30s`, **When** học sinh xem kết quả hoặc cố mở review, **Then** chỉ có điểm tổng; không có answer key, `isCorrect`, đúng/sai từng câu hay trường tương đương trong bất kỳ phản hồi nào.
2. **[AC-008-05]** **Given** giờ server đã vượt mốc đó, **When** chính học sinh mở review, **Then** thấy câu trả lời, đáp án đúng và đúng/sai từng câu trên giao diện `hs-ket-qua` khớp wireframe T-013 (dùng `studentAnswerLabel`/`correctAnswerLabels` để không hiện UUID nội bộ, có bộ lọc `Tất cả` / `Sai` và badge `Đúng` / `Sai`).
3. **[AC-008-06]** **Given** Writing chỉ có bản chấm nháp, **When** học sinh mở kết quả, **Then** chỉ thấy trạng thái chờ chấm; không thấy điểm, nhận xét hoặc gợi ý AI.

### User Story 3 - Giáo viên chấm Writing (Priority: P1, MUST)

Giáo viên sở hữu lớp mở bài Writing đã nộp, đọc bài và số từ ở khung trái, nhập bốn điểm cùng nhận xét ở khung phải, lưu nháp và công bố khi đủ điểm.

**Independent Test**: Lưu bản nháp chưa đủ bốn điểm, kiểm tra học sinh chưa thấy; công bố bản đủ bốn điểm, kiểm tra kết quả xuất hiện đúng một lần và không sửa sau công bố.

**Acceptance Scenarios**:

1. **[AC-008-07]** **Given** bài Writing đã nộp, **When** giáo viên sở hữu lớp mở màn chấm, **Then** thấy bài bất biến, số từ và bốn tiêu chí TR, CC, LR, GRA.
2. **[AC-008-08]** **Given** điểm thuộc 0–9 bước 0,5 và nhận xét theo tiêu chí, **When** lưu nháp, **Then** bản chấm ghi người chấm nhưng học sinh vẫn chỉ thấy trạng thái đã nộp.
3. **[AC-008-09]** **Given** đủ bốn điểm hợp lệ, **When** giáo viên công bố, **Then** band tổng và điểm/nhận xét của bốn tiêu chí cùng hiện cho học sinh; bản công bố không sửa được trong MVP.
4. **[AC-008-10]** **Given** thiếu điểm hoặc điểm ngoài miền, **When** công bố, **Then** từ chối và chỉ rõ tiêu chí lỗi; không lộ bản chấm nháp.

### User Story 4 - Gợi ý AI cho giáo viên (Priority: P2, SHOULD)

Giáo viên có thể yêu cầu và xem trạng thái gợi ý AI trên màn chấm, giữ nguyên khả năng chấm tay. Chỉ làm khi T-039 cung cấp dịch vụ và PO cho phép kéo SHOULD.

**Independent Test**: Với dịch vụ AI giả lập, yêu cầu gợi ý, xem đang xử lý/thành công/thất bại và xác nhận điểm nhập tay không bị ghi đè hoặc tự công bố.

**Acceptance Scenarios**:

1. **[AC-008-11]** **Given** AI được bật, **When** giáo viên yêu cầu gợi ý, **Then** giao diện tiếp tục cho nhập điểm và hiển thị trạng thái từ dịch vụ.
2. **[AC-008-12]** **Given** AI lỗi hoặc bị tắt, **When** giáo viên chấm tay, **Then** lưu nháp/công bố MUST vẫn hoạt động.

### Edge Cases

- Mốc mở đáp án là deadline Assignment, không phải `endsAt` của Attempt; đúng tại mốc vẫn ẩn, chỉ mở khi giờ server lớn hơn mốc.
- Học sinh khác, giáo viên không sở hữu lớp, bài chưa nộp và sai kỹ năng không được xem dữ liệu ngoài quyền.
- Đề thiếu bảng band cho đúng số câu phải bị chặn ở khâu giao bài; Cluster C không tự tạo bảng hay quy đổi tuyến tính.
- Điền từ: việc trim khoảng trắng và giới hạn số từ còn gắn `[Đề xuất]` trong BR-GRD-01; cần PO xác nhận trước khi khóa test theo cách đó.
- Bản công bố đồng thời hoặc gửi lại phải giữ một kết quả duy nhất; sau công bố từ chối sửa theo API v1.1.1.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-GRD-01** (MUST): Chấm Reading ngay khi nộp, đếm câu đúng và dùng bảng band cấu hình cho đúng số câu; MCQ/TFNG/YNNG so khớp đáp án, điền từ so khớp không phân biệt hoa/thường, bỏ trống sai (`BR-GRD-01`, `UC-08`).
- **FR-GRD-02** (MUST): Màn chấm Writing chia đôi, bài làm và số từ bên trái, rubric bên phải theo `gv-cham` đã duyệt (`BR-GRD-03`, `UC-07`).
- **FR-GRD-03** (MUST): Bốn tiêu chí TR, CC, LR, GRA, mỗi điểm 0–9 bước 0,5, nhận xét riêng và lưu người chấm (`BR-GRD-03`, `UC-07`).
- **FR-GRD-04** (MUST): Band tổng là trung bình bốn điểm làm tròn về 0,5 gần nhất; bốn mẫu chuẩn: 6.125→6.0, 6.25→6.5, 6.625→6.5, 6.75→7.0 (`BR-GRD-04`, `UC-07`).
- **FR-GRD-05** (MUST): Lưu nháp không hiển thị cho học sinh; công bố điểm hợp lệ mới hiển thị; không sửa sau công bố theo API v1.1.1 (`BR-GRD-05`, `UC-07`).
- **FR-GRD-06** (MUST): Chỉ cấp đáp án và đúng/sai từng câu khi giờ server **lớn hơn** deadline Assignment + 30 giây (`BR-GRD-02`, `NFR-SEC-02`, `NFR-TIME-02`, `UC-08`).
- **FR-GRD-07** (SHOULD, chỉ T-040 frontend): Hiển thị yêu cầu và trạng thái gợi ý, cho giáo viên chủ động chấp nhận/sửa; AI không công bố điểm (`BR-GRD-06`, `NFR-PERF-02`, `NFR-SEC-04`, `UC-07`). Backend AI thuộc T-039 của Cluster A.
- **NFR-SEC-01** (T-037): Kiểm chứng phiên 24 giờ, mật khẩu băm và không ghi bí mật vào log (`TC-004`).
- **NFR-SEC-02** (T-037): Kiểm chứng phản hồi trước và sau deadline + 30 giây, kể cả `isCorrect` và các alias (`TC-026`).
- **NFR-PERF-01** (T-037): Kiểm thử tải thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) p95 < 500 ms với 50 học sinh × 20 bài được giao; bổ sung API-35 kết quả trong kịch bản tải.
- **NFR-SEC-03** (T-037): Quét bí mật trong repo/CI (gitleaks) và kiểm tra không có khóa Supabase/Railway/LLM trong mã, log hay bundle frontend.
- **NFR-MNT-01** (MUST): Unit/integration test cho logic chấm điểm và bảo mật đạt mục tiêu độ phủ nghiệp vụ ít nhất 60%; test truy vết theo `TC-025`, `TC-026`, `TC-028`, `TC-029`, `TC-004`.
- **FR-AUTH-03** (MUST): Mọi thao tác chấm/xem kết quả kiểm tra vai trò, quyền sở hữu lớp hoặc bài và quyền xem lịch sử tại server; người không có quyền không nhận dữ liệu bài làm.

### Key Entities

- **Attempt / AttemptAnswer**: Bài đã nộp, câu trả lời đóng băng, số đúng, band và trạng thái kết quả.
- **Assignment**: Deadline quyết định thời điểm công bố đáp án Reading.
- **BandScale**: Bảng quy đổi theo đúng tổng số câu; do dữ liệu được nhóm xác nhận cung cấp.
- **Grade / GradeItem**: Một bản chấm Writing cho bài luận, bốn tiêu chí và trạng thái nháp/công bố.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% ví dụ Reading đã biết đáp án trả đúng số câu và band theo bảng cấu hình; không dùng phép quy đổi tuyến tính.
- **SC-002**: 0 trường đáp án hoặc đúng/sai từng câu được cung cấp cho Student trước và đúng tại deadline + 30 giây trong TC-026; sau mốc, chính chủ bài xem được từng câu.
- **SC-003**: 4/4 ví dụ làm tròn BR-GRD-04 cho đúng band.
- **SC-004**: Nháp Writing không lộ điểm/nhận xét; bản đủ bốn điểm công bố một lần và học sinh thấy cả bốn tiêu chí, nhận xét, band.
- **SC-005**: 100% tác vụ MUST tiếp tục được hoàn thành khi chức năng AI tắt.
- **SC-006** (T-037): Kịch bản tải 50 học sinh × 20 bài đạt p95 < 500 ms cho thao tác chính; quét bí mật không phát hiện bí mật thật.

## Assumptions and approval boundaries

- Google Doc T-026 là **bản nháp planning**, chưa merge vào `main` ngày 07/12. Việc chuyển T-031/T-034/T-040 sang Khánh, hạn 13/12, các mốc H0–H6 và cờ SHOULD là kế hoạch chờ PO duyệt; `docs/planning/sprint-plan.md` vẫn là baseline hiện hành.
- H0 (dự kiến 07/12, **chưa ghi nhận kết quả** tại 10/12): chốt giao diện hàm chấm Reading và URL trang kết quả; chưa áp đặt URL/hàm mới ngoài hợp đồng đã duyệt.
- H1: Quang sở hữu **một migration chung** cho `attempts`, `attempt_answers`, `grades`, `grade_items`; Cluster C chỉ review, không tạo migration trùng. Trạng thái 10/12: đã có commit `27a12b1` trên nhánh `feat/T-027-attempt-schema`, chưa merge vào `main`.
- H2: Khánh bàn giao hàm chấm Reading cho Cluster A để API-30 và job tự đóng gọi cùng một hàm.
- H5: Khánh bàn giao API-32..34; H6: bàn giao `hs-ket-qua` và `gv-cham` cho Cluster B/D tích hợp, theo mốc bản nháp T-026.
- T-035 của Vũ tổng hợp coverage/traceability; unit và integration cho logic Cluster C thuộc PR Cluster C. TC-027 E2E do Quân theo bản nháp; TC-025/028/029 và TC-026/004 có owner trong baseline khác nhau, cần cập nhật sau planning.
- Chỉ bắt đầu T-040 nếu PO kéo SHOULD, T-034 MUST hoàn tất, T-039 của Quang có API-37/38; mặc định tắt. Các điều kiện cắt SHOULD trong T-026 là **đề xuất**.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-12-07 | Khánh | Khởi tạo đặc tả `008-grading-results` cho Sprint 2 Cluster C (`T-030`, `T-031`, `T-033`, `T-034`, `T-037`, `T-040`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mã truy vết `AC-008-01..12` cho 12 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-29 | Vũ | Gộp thay đổi của PR #53: `AC-008-05` nêu rõ giao diện `hs-ket-qua`, nhãn đáp án thay UUID, bộ lọc và badge (`T-031`). |
