# Checklist thực hiện của Quân — Sprint 2

Các ô biểu thị công việc cần nghiệm thu. T-026 là nguồn phân công của tuần 07–13/12/2026.

## Thứ Hai 07/12 · Chuẩn bị T-038

- [ ] Gửi bộ đặc tả 009 cho Vũ review. Đối chiếu phạm vi cụm D, SEQ-18, API-39 và tiêu chí TC-035.
- [ ] Viết seed demo, chạy hai lần trên PostgreSQL local. So sánh số lượng, liên kết lớp và dữ liệu sắp tới. Kiểm tra cơ chế từ chối đích production hoặc chưa xác định bằng cấu hình thử, trước khi có thao tác ghi.

## Thứ Ba 08/12 · H3

- [ ] Chạy TC-035 trên staging mới. Mở URL công khai, đăng nhập và xác nhận bộ demo đủ 1 giáo viên, 2 lớp, 15 học sinh, 3 đề. Ghi cách tái hiện trong `e2e/README.md`.
- [ ] Xin Vũ review, kiểm tra CI, merge T-038 và lưu bằng chứng staging cho H3 trước 20:00.
- [x] Nối API-39 vào hai phần bài sắp hết hạn và buổi học sắp tới của `hs-trang-chu`. [Thẻ T-032 trên Trello](https://trello.com/c/ARiyrn8q)

## Thứ Tư 09/12 · T-032 và TC-030

- [x] Đối chiếu bố cục T-013, kiểm tra lớp ngoài quyền, dữ liệu rỗng và lỗi tải. TC-030 đạt trên Chromium, Edge và Firefox ở 1280 × 720 trên local.
- [ ] Hoàn thành review và merge T-032. Chạy TC-030 bằng học sinh demo trên API thật, lưu kết quả và chuẩn bị dữ liệu độc lập cho E2E.

## Trước H6 · Thứ Sáu 11/12, 20:00

- [ ] T-036 — Đối chiếu 4 kịch bản UC-04/UC-06. Chạy TC-017, TC-019, TC-020, TC-021, TC-022 và TC-027 khi các luồng liên quan sẵn sàng.
- [ ] T-043 — Chạy lại bộ hồi quy, cập nhật truy vết và sheet 09. Xác nhận 0 lỗi Critical/High còn mở trước chốt tính năng.
- [ ] SHOULD — Chỉ bắt đầu T-041 sau khi T-032 đã merge và còn đủ thời gian. Sau T-041 mới ghép giao diện T-042 và chạy TC-037. Nếu H5 trễ, bỏ phần SHOULD theo T-026.
