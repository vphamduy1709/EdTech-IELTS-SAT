# Feature Specification: Cluster C — Grading & Results

**Feature Branch**: `feat/008-grading-results`
**Created**: 2026-12-07
**Status**: Implemented (`CR-11` / `D-18`, 2026-12-31)
**Input**: Sprint 2 Cluster C: T-030, T-031, T-033, T-034, T-037 MUST; T-040 SHOULD.

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-GRD-01) - Reading được chấm khi nộp (Priority: P1, MUST)

Học sinh nộp Reading và nhận tổng số câu đúng cùng band từ bảng quy đổi đúng số câu của đề. Đây là kết quả tổng hợp, chưa phải phần xem đáp án.

**Independent Test**: Nộp một bài có đáp án đã biết; đối chiếu điểm thô và band với bảng đã cấu hình, kể cả câu bỏ trống và đề không đủ 40 câu.

**Acceptance Scenarios**:

1. **[AC1-US-GRD-01]** **Given** bài Reading đã nộp và bảng quy đổi hợp lệ cho đúng tổng số câu, **When** chấm, **Then** lưu một kết quả ổn định gồm số đúng, tổng câu và band.
2. **[AC1-US-GRD-01]** **Given** câu Multiple Choice, TFNG/YNNG, điền từ và câu bỏ trống, **When** chấm, **Then** đối chiếu từng dạng theo BR-GRD-01; câu bỏ trống sai.
3. **[AC2-US-GRD-01]** **Given** cùng bài được yêu cầu nộp lại hoặc tự đóng đồng thời, **When** kết quả đã có, **Then** không chấm hai lần hoặc thay đổi kết quả đã lưu.

**History (US1):**
- v1 (2026-12-07, Khánh): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

### User Story 2 (US-GRD-02, US-GRD-04, US-GRD-09) - Xem kết quả và đáp án an toàn (Priority: P1, MUST)

Học sinh xem ngay điểm và đáp án từng câu Reading sau khi nộp và được chấm tự động (`CR-11`), trong khi dữ liệu đề lúc đang làm bài (`in_progress`) tuyệt đối không chứa đáp án và người khác không xem được. Học sinh Writing chỉ thấy điểm và nhận xét sau khi giáo viên công bố.

**Independent Test**: Gọi trực tiếp dữ liệu đề/kết quả khi bài đang làm (`in_progress`), khi đã nộp (kể cả trước deadline), bằng tài khoản sở hữu và tài khoản khác; kiểm tra hiển thị trên `hs-ket-qua`.

**Acceptance Scenarios**:

1. **[AC2-US-GRD-02]** **Given** Reading đang làm (`in_progress`) hoặc người gọi không phải chủ bài làm, **When** mở đề an toàn hoặc cố gọi review/result, **Then** bị từ chối (`409 ATTEMPT_NOT_SUBMITTED` / `404` / `403`); không có answer key, `isCorrect`, đúng/sai từng câu hay trường tương đương trong bất kỳ phản hồi nào (`CR-11`, thay thế điều kiện khóa theo `deadline + 30s` cũ).
2. **[AC1-US-GRD-02]** **Given** Reading đã `submitted` và `graded` (kể cả trước deadline bài giao, theo `CR-11`), **When** chính học sinh mở trang kết quả và review, **Then** thấy ngay band, số câu đúng, câu trả lời, đáp án đúng và đúng/sai từng câu trên giao diện `hs-ket-qua` khớp wireframe T-013 (dùng `studentAnswerLabel`/`correctAnswerLabels` để không hiện UUID nội bộ, có bộ lọc `Tất cả` / `Sai` và badge `Đúng` / `Sai`).
3. **[AC1-US-GRD-04]** **Given** Writing chỉ có bản chấm nháp, **When** học sinh mở kết quả, **Then** chỉ thấy trạng thái chờ chấm; không thấy điểm, nhận xét hoặc gợi ý AI.
4. **[AC2-US-GRD-09]** **Given** bài Reading đã nộp và chấm, **When** học sinh xem lại câu Multiple Choice, **Then** câu trả lời và đáp án hiện dạng "B. nội dung lựa chọn", không hiện mã nội bộ của phương án (`FR-GRD-12`).

**History (US2):**
- v1 (2026-12-07, Khánh): Khởi tạo — Reading khóa đáp án trước `assignment.deadline + 30s` (`AC-008-04`, `AC-008-05`).
- v2 (2026-12-29, Vũ): PR #53 (`T-031`) — `AC-008-05` bổ sung hiển thị nhãn đáp án thay UUID, bộ lọc `Tất cả` / `Sai` và badge `Đúng` / `Sai`.
- v3 (2026-12-30, PO Vũ): `CR-11` / `D-18` — cập nhật `AC-008-04`, `AC-008-05`: mở đáp án Reading ngay sau `submitted` + `graded` (kể cả trước deadline), giữ chặn khi `in_progress` và người ngoài.
- v4 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v5 (2027-01-01, Quang): `CR-14` / `D-21` — thêm `AC2-US-GRD-09` (đáp án theo nhãn).

### User Story 3 (US-GRD-03, US-GRD-04, US-GRD-09) - Giáo viên chấm Writing (Priority: P1, MUST)

Giáo viên sở hữu lớp mở bài Writing đã nộp, đọc bài và số từ ở khung trái, nhập bốn điểm cùng nhận xét ở khung phải, lưu nháp và công bố khi đủ điểm.

**Independent Test**: Lưu bản nháp chưa đủ bốn điểm, kiểm tra học sinh chưa thấy; công bố bản đủ bốn điểm, kiểm tra kết quả xuất hiện đúng một lần và không sửa sau công bố.

**Acceptance Scenarios**:

1. **[AC2-US-GRD-03]** **Given** bài Writing đã nộp, **When** giáo viên sở hữu lớp mở màn chấm, **Then** thấy bài bất biến, số từ và bốn tiêu chí TR, CC, LR, GRA.
2. **[AC1-US-GRD-04]** **Given** điểm thuộc 0–9 bước 0,5 và nhận xét theo tiêu chí, **When** lưu nháp, **Then** bản chấm ghi người chấm nhưng học sinh vẫn chỉ thấy trạng thái đã nộp.
3. **[AC1-US-GRD-04]** **Given** đủ bốn điểm hợp lệ, **When** giáo viên công bố, **Then** band tổng và điểm/nhận xét của bốn tiêu chí cùng hiện cho học sinh.
4. **[AC2-US-GRD-04]** **Given** thiếu điểm của ít nhất một tiêu chí, **When** công bố, **Then** từ chối và chỉ rõ tiêu chí thiếu; không lộ bản chấm nháp.
5. **[AC1-US-GRD-03]** **Given** Teacher nhập đủ bốn tiêu chí, **When** hệ thống tính band tổng, **Then** trung bình `.25` làm tròn lên `.5` và `.75` làm tròn lên band kế tiếp (6.25 → 6.5; 6.75 → 7.0) (`BR-GRD-04`).
6. **[AC3-US-GRD-03]** **Given** Teacher đang chấm, **When** gửi điểm ngoài 0–9 hoặc không theo bước 0,5, **Then** server từ chối (`422`) và không lưu (`BR-GRD-03`).
7. **[AC3-US-GRD-04]** **Given** điểm đã công bố, **When** Teacher lưu điểm hoặc nhận xét mới, **Then** server từ chối (`409`) và điểm đã công bố giữ nguyên.
8. **[AC1-US-GRD-09]** **Given** bài Writing đã nộp, **When** Teacher mở màn chấm, **Then** đề bài và số từ tối thiểu hiện cạnh bài làm (`FR-GRD-12`).

**History (US3):**
- v1 (2026-12-07, Khánh): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề; thêm kịch bản `AC1-US-GRD-03` (đã có trong `user-stories.md` nhưng spec chưa ghi).
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm `AC3-US-GRD-03` tách từ `AC2-US-GRD-04`, `AC3-US-GRD-04` tách từ `AC1-US-GRD-04`, và `AC1-US-GRD-09`.

### User Story 4 (US-GRD-05) - Gợi ý AI cho giáo viên (Priority: P2, SHOULD)

Giáo viên có thể yêu cầu và xem trạng thái gợi ý AI trên màn chấm, giữ nguyên khả năng chấm tay. Chỉ làm khi T-039 cung cấp dịch vụ và PO cho phép kéo SHOULD.

**Independent Test**: Với dịch vụ AI giả lập, yêu cầu gợi ý, xem đang xử lý/thành công/thất bại và xác nhận điểm nhập tay không bị ghi đè hoặc tự công bố.

**Acceptance Scenarios**:

1. **[AC1-US-GRD-05]** **Given** AI được bật, **When** giáo viên yêu cầu gợi ý, **Then** giao diện tiếp tục cho nhập điểm và hiển thị trạng thái từ dịch vụ.
2. **[AC2-US-GRD-05]** **Given** AI lỗi hoặc bị tắt, **When** giáo viên chấm tay, **Then** lưu nháp/công bố MUST vẫn hoạt động.

**History (US4):**
- v1 (2026-12-07, Khánh): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

### Edge Cases

- Reading mở đáp án ngay khi Attempt chuyển sang `submitted` và `graded` (`CR-11`, thay thế quy tắc khóa theo `assignment.deadline + 30s`); khi `in_progress` vẫn tuyệt đối ẩn đáp án. *(Listening giữ nguyên khóa theo `deadline + 30s` theo `BR-GRD-08`.)*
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
- **FR-GRD-06** (MUST): Cấp đáp án và đúng/sai từng câu Reading cho chính chủ bài làm ngay sau khi Attempt đã `submitted` và `graded` (`BR-GRD-02`, `NFR-SEC-02`, `UC-08`, `CR-11`); chặn khi bài đang `in_progress`.
- **FR-GRD-07** (SHOULD, chỉ T-040 frontend): Hiển thị yêu cầu và trạng thái gợi ý, cho giáo viên chủ động chấp nhận/sửa; AI không công bố điểm (`BR-GRD-06`, `NFR-PERF-02`, `NFR-SEC-04`, `UC-07`). Backend AI thuộc T-039 của Cluster A.
- **NFR-SEC-01** (T-037): Kiểm chứng phiên 24 giờ, mật khẩu băm và không ghi bí mật vào log (`TC-004`).
- **NFR-SEC-02** (T-037): Kiểm chứng không lộ đáp án/alias `isCorrect` khi bài Reading đang `in_progress` hoặc người gọi không phải chủ bài, và trả đáp án ngay cho chủ bài sau khi nộp (`TC-026`, `CR-11`).
- **NFR-PERF-01** (T-037): Kiểm thử tải thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) p95 < 500 ms với 50 học sinh × 20 bài được giao; bổ sung API-35 kết quả trong kịch bản tải.
- **NFR-SEC-03** (T-037): Quét bí mật trong repo/CI (gitleaks) và kiểm tra không có khóa Supabase/Railway/LLM trong mã, log hay bundle frontend.
- **NFR-MNT-01** (MUST): Unit/integration test cho logic chấm điểm và bảo mật đạt mục tiêu độ phủ nghiệp vụ ít nhất 60%; test truy vết theo `TC-025`, `TC-026`, `TC-028`, `TC-029`, `TC-004`.
- **FR-AUTH-03** (MUST): Mọi thao tác chấm/xem kết quả kiểm tra vai trò, quyền sở hữu lớp hoặc bài và quyền xem lịch sử tại server; người không có quyền không nhận dữ liệu bài làm.

### Key Entities

- **Attempt / AttemptAnswer**: Bài đã nộp, câu trả lời đóng băng, số đúng, band và trạng thái kết quả.
- **Assignment**: Lưu phạm vi lớp, đề thi và hạn nộp; với Reading không còn khóa xem đáp án sau nộp (`CR-11`).
- **BandScale**: Bảng quy đổi theo đúng tổng số câu; do dữ liệu được nhóm xác nhận cung cấp.
- **Grade / GradeItem**: Một bản chấm Writing cho bài luận, bốn tiêu chí và trạng thái nháp/công bố.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% ví dụ Reading đã biết đáp án trả đúng số câu và band theo bảng cấu hình; không dùng phép quy đổi tuyến tính.
- **SC-002**: 0 trường đáp án hoặc đúng/sai từng câu được cung cấp cho Student khi đang làm bài (`in_progress`) hoặc cho người không phải chủ bài trong TC-026; ngay sau khi nộp & chấm Reading (kể cả trước deadline), chính chủ bài xem được từng câu (`CR-11`).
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
| 1.3 | 2026-12-30 | Vũ | Áp dụng `CR-11` / `D-18`: cập nhật `AC-008-04`, `AC-008-05`, `FR-GRD-06`, `NFR-SEC-02`, `SC-002` — mở đáp án Reading ngay sau khi `submitted` + `graded` (thay thế khóa `deadline + 30s` cũ), giữ chặn khi `in_progress` và kiểm tra chủ bài. |
| 1.4 | 2026-12-31 | Vũ | Hoàn tất triển khai code & test cho `CR-11` (`UC-08`); chuyển trạng thái đặc tả từ `Draft for PO review` sang `Implemented`. |
| 1.5 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-008-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.6 | 2027-01-01 | Quang | Áp dụng `CR-14` / `D-21`: thêm `AC3-US-GRD-03` (điểm không hợp lệ), `AC3-US-GRD-04` (không sửa sau công bố), `AC1-US-GRD-09`, `AC2-US-GRD-09` (ngữ cảnh khi chấm và xem lại). Hành vi không đổi. |
