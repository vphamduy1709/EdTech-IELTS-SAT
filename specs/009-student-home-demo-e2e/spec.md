# 009 — Trang chủ học sinh, dữ liệu demo và kiểm thử Sprint 2

**Bản nháp ngày 07/12/2026.** Quân phụ trách cụm D, Vũ review. Lịch và phân công theo Sprint 2 Planning (T-026), mục “Kế hoạch từng ngày”. Các mã yêu cầu, hợp đồng API và kết quả mong đợi lấy từ tài liệu trong repo.

## Tình huống sử dụng và tiêu chí nghiệm thu

### 1. Nhóm có thể chạy lại buổi demo trên staging (MUST · T-038)

- Trên môi trường mới, chạy seed tạo 1 giáo viên, 2 lớp, 15 học sinh và 3 đề. Giáo viên sở hữu lớp, học sinh có ghi danh, lớp có bài được giao còn hạn và buổi học sắp tới. Người review mở được URL công khai và đăng nhập bằng tài khoản demo (NFR-DEP-01, TC-035).
- Chạy lại hai lần trên cùng cơ sở dữ liệu cho cùng số lượng và quan hệ trong bộ demo. Dữ liệu do người khác tạo được giữ nguyên. Khi đích là production hoặc chưa xác định được đích, lệnh dừng trước lần ghi đầu tiên.

### 2. (US-DSH-01) Học sinh biết bài nào sắp hết hạn và buổi học nào sắp tới (MUST · T-032)

- Học sinh đăng nhập, mở màn hình `hs-trang-chu` và thấy bài chưa nộp còn hạn của các lớp còn hoạt động mà mình đang ghi danh. Bài chưa mở cũng xuất hiện, sắp theo hạn nộp. Quyền bắt đầu hoặc tiếp tục làm bài lấy từ server theo BR-ASG-06 và hợp đồng API-39.
- Cùng màn hình hiển thị các buổi học sắp tới. Bài và lịch của lớp khác không xuất hiện. Mỗi danh sách rỗng có trạng thái riêng để học sinh vẫn đọc được danh sách còn dữ liệu. Khi tải lỗi, giao diện báo lỗi phân biệt được với danh sách rỗng.
- Nghiệm thu FR-DSH-01 bằng TC-030 trên API thật và đối chiếu hai phần với [wireframe T-013](../../docs/design/README.md). Server kiểm tra phiên, vai trò và ghi danh (FR-AUTH-03).

**Kịch bản nghiệm thu:**

1. **[AC1-US-DSH-01]** **Given** Student đang ghi danh ở lớp có bài còn hạn và buổi học sắp tới, **When** mở trang chủ, **Then** thấy bài kèm hạn nộp, trạng thái và buổi học kèm link phòng học.
2. **[AC2-US-DSH-01]** **Given** có lớp Student không tham gia hoặc đã bị xóa khỏi lớp, **When** mở trang chủ, **Then** không thấy bài và buổi học của lớp đó.

**History (US-DSH-01):**
- v1 (2026-12-07, Quân): Khởi tạo.
- v2 (2027-01-01, Quang): `CR-13` / `D-20` — cấp mã `AC1-US-DSH-01`, `AC2-US-DSH-01` cho các ý đã có.

### 3. Nhóm tái hiện được các luồng quan trọng trước khi chốt Sprint (MUST · T-036, T-043)

| Phép thử | Kết quả người review kiểm tra |
| --- | --- |
| TC-017, TC-019 | Đồng hồ cảnh báo ở mốc 5 phút. Sau khi trả lời 5 câu, bản lưu trên máy đủ trong 1 giây, server đủ trong 10 giây. |
| TC-020, TC-021 | Khi mất mạng có báo offline. Sau khi kết nối lại, server nhận đủ câu trong 10 giây. Tải lại hoặc đổi máy khôi phục được phần đã đồng bộ, thời gian còn lại lệch tối đa 2 giây so với server. |
| TC-022, TC-027 | Hộp xác nhận nộp hiển thị số câu bỏ trống. Giáo viên mở bài Writing thấy bài làm, số từ và nhập được điểm 4 tiêu chí từ 0 đến 9 theo bước 0,5 cùng nhận xét. |

T-036 cần bằng chứng 4/4 kịch bản nghiệm thu UC-04 và UC-06 theo [đặc tả use case](../../docs/requirements/use-case-specification.md). TC-027 kiểm tra thêm luồng chấm Writing của UC-07. Khi chốt T-043, chạy lại bộ hồi quy và xác nhận số lỗi Critical/High còn mở bằng 0.

### 4. (US-DSH-02, US-DSH-03) Giáo viên xem thống kê và xuất điểm lớp mình (SHOULD · T-041, T-042)

Giáo viên xem tỷ lệ nộp và band trung bình từng bài được giao, tải CSV chứa điểm của lớp mình. Giáo viên khác không thể xem hoặc xuất điểm lớp này (FR-DSH-02, FR-DSH-04). TC-037 đo thời gian hiển thị dưới 1 giây với bộ dữ liệu hiệu năng 50 học sinh × 20 bài giao (NFR-PERF-04). Bộ dữ liệu này phục vụ phép đo riêng.

**Kịch bản nghiệm thu:**

1. **[AC1-US-DSH-02]** **Given** lớp có bài đã nộp, điểm nháp và điểm đã công bố, **When** giáo viên sở hữu lớp mở dashboard, **Then** thấy tỷ lệ nộp và band trung bình từng bài, chỉ tính điểm đã công bố hoặc tự chấm, trong dưới 1 giây với 50 học sinh × 20 bài.
2. **[AC2-US-DSH-02]** **Given** người gọi là học sinh hoặc giáo viên khác, **When** mở dashboard của lớp, **Then** bị từ chối và không có số liệu trong phản hồi.
3. **[AC1-US-DSH-03]** **Given** lớp có học sinh và điểm, **When** giáo viên sở hữu lớp xuất CSV, **Then** file có đủ học sinh và điểm từng bài, điểm chưa công bố để trống.
4. **[AC2-US-DSH-03]** **Given** người gọi là học sinh hoặc giáo viên khác, **When** xuất CSV của lớp, **Then** bị từ chối và không có file.

**History (US-DSH-02, US-DSH-03):**
- v1 (2026-12-07, Quân): Khởi tạo.
- v2 (2027-01-01, Quang): `CR-13` / `D-20` — cấp mã AC của `US-DSH-02`, `US-DSH-03` cho các ý đã có.

## Nguồn đối chiếu

[Yêu cầu chức năng](../../docs/requirements/functional-requirements.md) · [Yêu cầu phi chức năng](../../docs/requirements/non-functional-requirements.md) · [Quy tắc nghiệp vụ](../../docs/requirements/business-rules.md) · [Danh mục test case](../../docs/planning/testing-and-quality.md)

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-12-07 | Quân | Khởi tạo đặc tả `009-student-home-demo-e2e` cho Sprint 2 Cluster D (`T-032`, `T-036`, `T-038`, `T-041..043`). |
| 1.1 | 2026-12-29 | Vũ | Bổ sung mục History để đồng bộ chuẩn tài liệu spec toàn dự án. |
| 1.2 | 2027-01-01 | Quang | Áp dụng `CR-13` / `D-20`: thêm kịch bản có mã AC cho `US-DSH-01`, `US-DSH-02`, `US-DSH-03`. Hành vi không đổi. |
