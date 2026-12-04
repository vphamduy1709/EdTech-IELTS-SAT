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

## Thiết kế giao diện (T-013, đã chốt)

Nguồn chuẩn là [`docs/design/README.md`](../docs/design/README.md):

- **Ứng dụng** ([`design-1/app/wireframe.html`](../docs/design/design-1/app/wireframe.html)): Phương án B (sidebar trái cho cả Teacher và Student), kiểu `Inset` trên nền `#f4f4f6`, font `Inter`, sắc `Vivid`, màu nhấn `#2563eb` / `#1d4ed8`, gradient tới `#7c3aed`, select tự dựng.
- **Phòng thi** ([`design-1/exam-room/wireframe.html`](../docs/design/design-1/exam-room/wireframe.html)): Phương án B, kiểu `Luyện tập (Ấm)` (nền `#f7f6f3`, font `Be Vietnam Pro`), desktop-only `>= 1280×720`.
- Token màu dùng chung nằm ở `src/styles/tokens.css` (CSS variables). Màn soạn đề (`src/features/exam/`, T-019) đã dùng token này. Khung ứng dụng (`AppLayout`, hiện là thanh trên) và các màn lớp học chưa chuyển sang sidebar và token mới; việc đó thuộc một task giao diện riêng.

## Soạn đề T-019

- Teacher → `/teacher/exams`: danh sách đề, lọc Nháp / Đã xuất bản và theo kỹ năng, tạo đề Reading hoặc Writing.
- `/teacher/exams/:examId`: soạn đề Reading (1–3 passage, nhóm câu, 3 dạng câu, đổi thứ tự bằng nút lên/xuống) hoặc Writing Task 2; Lưu nháp, Xuất bản, sửa tiêu đề. Đề đã giao (`contentLocked`) chỉ sửa được tiêu đề.

## Lớp học T-017

Sau khi khởi tạo DB, chạy migration/seed và bật backend theo [README gốc](../README.md), chạy `npm run dev` trong `frontend/`, rồi mở `http://localhost:5173`.

- Đăng ký/đăng nhập Teacher → `/teacher/classes`: tạo lớp, mở chi tiết, sửa/archive, sao chép/tạo lại mã, xem/xóa học sinh sau xác nhận và tạo buổi học.
- Đăng ký/đăng nhập Student ở cửa sổ riêng → `/student/classes`: xem trước mã và giáo viên, xác nhận tham gia nhiều lớp, mở chi tiết và xem lịch/link Meet/Zoom.
- Chi tiết lớp: `/teacher/classes/:classId` hoặc `/student/classes/:classId`.
- Bản preview tại `/previews/classroom.html` chỉ dùng dữ liệu mẫu; hai route lớp học ở trên mới gọi API thật.

Frontend dùng `/api/v1` cùng origin qua proxy Vite (API contract v1.1 §2), cookie `session` được gửi bằng `credentials: include`. Backend local cần `CORS_ORIGIN=http://localhost:5173` khớp URL browser. Nếu dùng `127.0.0.1` hoặc port khác, cấu hình Origin backend tương ứng.

Xem [API contract v1.1.1](<../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và [cách chạy TC-006/TC-007](../e2e/README.md).

## Triển khai Vercel

`vercel.json` chuyển `/api/*` sang backend Railway để trình duyệt gọi API cùng origin (cookie `SameSite=Lax`, kiểm tra `Origin` chính xác theo API contract v1.1 §2). Trước khi deploy, thay `RAILWAY_BACKEND_URL_PLACEHOLDER.up.railway.app` bằng domain backend thật và đặt `CORS_ORIGIN` của backend bằng domain Vercel.
