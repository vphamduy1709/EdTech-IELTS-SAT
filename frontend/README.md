# Frontend (`Vite + React + TypeScript + Vitest + Vercel`)

Thư mục giao diện người dùng (deploy trên **Vercel**), tổ chức theo tính năng (feature-based).

## Cấu trúc dự kiến

- `src/components/`: UI primitives dùng chung (button, modal, banner, layout).
- `src/features/auth/`: Trang đăng ký, đăng nhập, bảo vệ route và điều hướng theo vai trò (`Teacher` / `Student`).
- `src/features/classroom/`: Quản lý lớp học, tham gia lớp bằng mã 6 ký tự, lịch buổi học.
- `src/features/exam/`: Trình soạn đề Reading và Writing Task 2 cho giáo viên.
- `src/features/exam-room/`: Phòng thi IELTS on Computer (`>= 1280x720`), split-screen, đếm ngược, lưu cục bộ & đồng bộ nền.
- `src/features/grading/`: Giao diện chấm Writing 4 tiêu chí và xem kết quả/đáp án.
- `src/features/dashboard/`: Trang chủ học sinh (deadline & buổi học sắp tới) và tổng quan giáo viên.

## Lớp học T-017

Sau khi khởi tạo DB, chạy migration/seed và bật backend theo [README gốc](../README.md), chạy `npm run dev` trong `frontend/`, rồi mở `http://localhost:5173`.

- Đăng ký/đăng nhập Teacher → `/teacher/classes`: tạo lớp, mở chi tiết, sửa/archive, sao chép/tạo lại mã, xem/xóa học sinh sau xác nhận và tạo buổi học.
- Đăng ký/đăng nhập Student ở cửa sổ riêng → `/student/classes`: xem trước mã và giáo viên, xác nhận tham gia nhiều lớp, mở chi tiết và xem lịch/link Meet/Zoom.
- Chi tiết lớp: `/teacher/classes/:classId` hoặc `/student/classes/:classId`.
- Bản preview tại `/previews/classroom.html` chỉ dùng dữ liệu mẫu; hai route lớp học ở trên mới gọi API thật.

Frontend dùng `/api/v1` cùng origin qua proxy Vite, cookie `sid` được gửi bằng `credentials: include`. Backend local cần `CORS_ORIGIN=http://localhost:5173` khớp URL browser. Nếu dùng `127.0.0.1` hoặc port khác, cấu hình Origin backend tương ứng.

Xem [hợp đồng JSON](../docs/architecture/classroom-api-contract.md), [nhật ký T-017](../docs/planning/t-017-updates.md), và [cách chạy TC-006/TC-007](../e2e/README.md). Proxy API trên Vercel staging còn cần cấu hình theo URL backend thực tế.
