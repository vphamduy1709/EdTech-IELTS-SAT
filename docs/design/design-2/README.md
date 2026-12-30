# Design 2: thêm theo dõi học sinh cho giáo viên

Mở rộng từ Design 1 đã chốt (Phương án B, Inset, Vivid, xanh biển). 17 màn cũ giữ nguyên, trừ tab Học sinh của Chi tiết lớp. **Trạng thái: phần theo dõi học sinh (`app/`) chờ duyệt, chưa được làm; phần `landing/` đã chốt theo CR-12.**

Mở `app/wireframe.html` bằng trình duyệt, không cần mạng.

| Màn | Thay đổi | FR liên quan |
| --- | --- | --- |
| GV · Tổng quan (`gv-tong-quan`) | Mới. 5 ô số liệu, khối Cần chú ý, band theo lớp, bài chờ chấm. Có 2 bố cục, đổi ở thanh trên | FR-DSH-02 |
| GV · Chi tiết lớp, tab Học sinh | Thay cột Email, Vào lớp bằng overall, L/R/W/S, còn thiếu, đúng hạn, ngày thi | FR-CLS-04 |
| GV · Hồ sơ học sinh (`gv-hoc-sinh`) | Mới. Thẻ học sinh, band theo thời gian, điểm yếu theo kỹ năng, bài tập, nhận xét | FR-DSH-03, FR-CLS-07 |
| Nhắc học sinh (GV) và chuông thông báo (HS) | Giáo viên gửi nhắc kèm bài; học sinh thấy popup và mục trong chuông, bấm vào là mở đúng bài | FR-NTF-01, cần thêm FR mới |

Menu Trạng thái có: xem nhanh, nhắc học sinh, đã gửi nhắc, có lời nhắc mới (HS), mở thông báo (HS), không ai cần chú ý, đang tải, chưa có học sinh, Writing chờ chấm, thiếu dữ liệu, sửa mục tiêu, viết nhận xét.

## Dữ liệu chưa có trong schema hiện tại

- Mục tiêu theo từng học sinh: overall, band tối thiểu, loại bài thi, ngày thi (hiện chỉ có `Class.targetBand`).
- Band Listening và Speaking, bài thi thử gộp đủ 4 kỹ năng.
- Thời điểm và số phút học theo ngày.
- Nhận xét sau buổi học.
- Bảng `notifications`: có trong thiết kế, chưa có trong `schema.prisma`. Lời nhắc cần thêm loại "giáo viên nhắc", bài gắn kèm, thời điểm đã xem.
- Gia hạn deadline riêng cho một học sinh.

## Trái với quyết định đã chốt, cần duyệt lại

MVP không hỗ trợ gia hạn deadline (chốt ngày 01/12/2026, FR-ASG-01, 02). Wireframe đang vẽ ô "Gia hạn tới" ở màn Nhắc học sinh và nút "Gia hạn" ở Hồ sơ học sinh. Nếu giữ quyết định cũ thì bỏ hai chỗ này, và lời nhắc chỉ gắn được với bài còn hạn.

BR-NTF-01 chưa có loại thông báo "giáo viên nhắc", cần bổ sung.

Số liệu trong wireframe là giả. Các ngưỡng cảnh báo (30 ngày trước thi, 7 ngày không học, giảm 1.0 band) là đề xuất, chưa chốt.

## Trang đăng nhập kiểu landing page

Mở `landing/index.html`. Gộp `/`, `/login` và `/register` vào một trang: đầu trang có ảnh màn hình sản phẩm lớn, form đăng nhập và tạo tài khoản mở dạng cửa sổ. Bên dưới là so sánh cách làm cũ, khối tính năng nền tối 5 tab (có phòng thi bấm thử), vòng cung 5 bước chạy theo cuộn, hỏi đáp. Khi làm thật, `/login` mở sẵn cửa sổ đăng nhập. **Trạng thái: đã chốt theo CR-12 / D-19 (31/12/2026).** Code React sẽ nằm ở `frontend/src/features/landing/` và `frontend/src/features/auth/` (T-082, PR riêng). Ba điểm bản cài đặt phải khác bản mẫu ghi ở [`docs/design/README.md`](../README.md).

Khác Design 1: font Be Vietnam Pro (app đang dùng Inter) và thêm màu vàng bút dạ quang `#ffe680`. Tab "Theo dõi học sinh" ghi "Sắp có" vì chưa được xây.
