# Research: Trang giới thiệu và đăng nhập

| # | Quyết định | Lý do | Phương án đã xét |
| --- | --- | --- | --- |
| R1 | Dùng phần tử `<dialog>` có sẵn của trình duyệt cho form | Có sẵn giữ focus, phím Esc và lớp nền; không thêm thư viện | Tự dựng bằng `div` (phải tự làm giữ focus); thư viện hộp thoại (thêm gói) |
| R2 | `/login` và `/register` là route con của trang giới thiệu | Link cũ, nút Back và link đăng nhập lại của phòng thi vẫn chạy | Mở form bằng trạng thái trong trang (không gửi link được) |
| R3 | Mọi link giữa ba địa chỉ đi qua một hàm chung giữ `reauth` và `next` | Mất tham số thì học sinh không quay về được bài đang thi (`AC-015-06`) | Lưu tạm trong trình duyệt (dễ còn sót giá trị cũ) |
| R4 | CSS của trang giới thiệu nằm trong phạm vi `.lp`, quy tắc cho phần tử gốc dùng `:where()` | Không đè lên màn trong app và không đè lên class của chính nó | Thêm thư viện CSS (trái với cách làm hiện tại của repo) |
| R5 | Tải trang giới thiệu bằng `lazy` thành gói riêng | Bản nháp làm gói JavaScript chung lên khoảng 600 KB, vượt ngưỡng cảnh báo 500 KB của Vite | Giữ một gói (người đã đăng nhập tải thừa) |
| R6 | Nhãn "Sắp có" gắn cho từng phần, gồm ảnh đầu trang | `D-19`: màn Tổng quan và lời nhắc chưa có trong app | Đổi ảnh đầu trang sang màn đã có (PO đã chọn giữ ảnh) |
| R7 | Bỏ hẳn nội dung về gợi ý AI | `D-19`: tính năng đang tắt mặc định (`FEATURE_AI_SUGGEST=false`) | Ghi "Sắp có" cho AI |

Không còn điểm nào cần làm rõ.
