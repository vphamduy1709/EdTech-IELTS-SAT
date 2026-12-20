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

- [ ] T-036 — Tổng hợp kết quả nghiệm thu UC-04/UC-06, chạy trên staging và ghi bằng chứng vào sheet 09.
- [ ] T-043 — Chạy lại bộ hồi quy, cập nhật truy vết và sheet 09. Xác nhận 0 lỗi Critical/High còn mở trước chốt tính năng.
- [x] SHOULD · T-041 — Triển khai API-40/42 sau khi T-032 lên main. Kiểm chứng backend với 50 học sinh × 20 bài, quyền giáo viên sở hữu lớp và xuất CSV. Mặc định tắt bằng `FEATURE_CLASS_DASHBOARD`.
- [x] SHOULD · T-042 — Nối tab Thống kê với API-40/42. TC-037 đạt trên Chromium, Firefox và Edge ở local. Lớp 50 học sinh × 20 bài hiển thị bảng dưới 1 giây và tải CSV đủ 1.000 dòng dữ liệu.
- [ ] Nghiệm thu TC-037 trên staging sau khi bật `FEATURE_CLASS_DASHBOARD` và build frontend với `VITE_FEATURE_CLASS_DASHBOARD=true`.

## Theo dõi T-036

- [x] Chạy lại TC-008 và TC-010 trong `e2e/tests/exam-authoring.spec.ts` cho hai kịch bản UC-04, cùng TC-027 chấm Writing trong `e2e/tests/assignment.spec.ts`. Cả ba ca đạt trên Chromium, Firefox và Edge ở local ngày 20/12/2026.
- [x] Chạy ca API của UC-06 trong `e2e/tests/attempt-sync.spec.ts`. Cả ba trình duyệt xác nhận backend giữ 10 đáp án, cờ xem lại và thời điểm kết thúc khi học sinh đăng nhập từ phiên trình duyệt khác.
- [ ] Khi T-028 nối phòng thi với API thật, hoàn thành TC-017 (đồng hồ), TC-019 (tự lưu), TC-020 (mất mạng và tự đồng bộ khi có mạng lại), TC-021 (khôi phục bài và đồng hồ) và TC-022 (xác nhận nộp từ phòng thi). So kết quả trên màn hình với API-31 và ghi bằng chứng kiểm thử.
