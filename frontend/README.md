# Frontend (`Vite + React + TypeScript + Vitest + Vercel`)

Thư mục giao diện người dùng (deploy trên **Vercel**), tổ chức theo tính năng (feature-based).

## Cấu trúc dự kiến

- `src/components/`: UI primitives dùng chung (layout, form field, phân trang, route bảo vệ).
- `src/lib/`: API client và hook dùng chung (`useResource`, `useIdempotencyKey`).
- `src/styles/tokens.css`: token giao diện T-013 (CSS variables).
- `src/features/auth/`: Trang đăng ký, đăng nhập, bảo vệ route và điều hướng theo vai trò (`Teacher` / `Student`).
- `src/features/classroom/`: Quản lý lớp học, tham gia lớp bằng mã 6 ký tự, lịch buổi học.
- `src/features/exam/`: Trình soạn đề Reading và Writing Task 2 cho giáo viên.
- `src/features/assignment/`: Giao bài cho lớp, danh sách bài được giao của học sinh (5 trạng thái) và danh sách nộp của giáo viên.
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

## Giao bài T-021

- Teacher → `/teacher/assignments` (lọc theo lớp bằng `?classId=`): giao đề đã xuất bản cho lớp với giờ mở, deadline và thời lượng; xem bài đã giao. `/teacher/assignments/:assignmentId/submissions`: ai đã nộp, thời điểm nộp, điểm và ai chưa nộp.
- Student → `/student/assignments`: bài được giao kèm 5 trạng thái Chưa mở / Đang mở / Đã nộp / Đã chấm / Quá hạn; `/student/assignments/:assignmentId`: chi tiết và cổng bắt đầu theo phản hồi server. Phòng thi thật nối ở Sprint 2 (T-027).
- Nhãn theo wireframe T-013: phía Giáo viên là "Bài đã giao" (menu, tiêu đề trang, link quay lại, nút trong chi tiết lớp); phía Học sinh là "Bài được giao".

## Lớp học T-017

Sau khi khởi tạo DB, chạy migration/seed và bật backend theo [README gốc](../README.md), chạy `npm run dev` trong `frontend/`, rồi mở `http://localhost:5173`.

- Đăng ký/đăng nhập Teacher → `/teacher/classes`: tạo lớp, mở chi tiết, sửa/archive, sao chép/tạo lại mã, xem/xóa học sinh sau xác nhận và tạo buổi học.
- Đăng ký/đăng nhập Student ở cửa sổ riêng → `/student/classes`: xem trước mã và giáo viên, xác nhận tham gia nhiều lớp, mở chi tiết và xem lịch/link Meet/Zoom.
- Chi tiết lớp: `/teacher/classes/:classId` hoặc `/student/classes/:classId`.
- Bản preview tại `/previews/classroom.html` chỉ dùng dữ liệu mẫu; hai route lớp học ở trên mới gọi API thật.

Frontend dùng `/api/v1` cùng origin qua proxy Vite (API contract v1.1 §2), cookie `session` được gửi bằng `credentials: include`. Backend local cần `CORS_ORIGIN=http://localhost:5173` khớp URL browser. Nếu dùng `127.0.0.1` hoặc port khác, cấu hình Origin backend tương ứng.

Xem [API contract v1.1.1](<../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>) và [cách chạy TC-006/TC-007](../e2e/README.md).

## Thống kê lớp T-042

Trong chi tiết lớp của giáo viên, tab **Thống kê** hiển thị tỷ lệ nộp và band trung bình theo bài đã giao. Nút **Xuất CSV** tải bảng điểm của cả lớp.

Đặt `VITE_FEATURE_CLASS_DASHBOARD=true` khi build frontend và `FEATURE_CLASS_DASHBOARD=true` trên backend để bật. Frontend gọi API-40/42 qua `/api/v1` cùng origin.

## Phòng thi mô phỏng T-022

Khởi động backend và frontend theo hướng dẫn ở trên, đăng nhập bằng tài khoản Student rồi mở một trong hai đường dẫn:

- Reading — `/student/exam-room/reading` · hai bài đọc, 12 câu, đồng hồ 60 phút.
- Writing — `/student/exam-room/writing` · Task 2, tối thiểu 250 từ, đồng hồ 40 phút.

Phòng thi dùng [Design 1 của T-013](../docs/design/design-1/exam-room/wireframe.html), Phương án B · Luyện tập (Ấm) · Xanh biển, với font Be Vietnam Pro được đóng gói cùng ứng dụng. Giao diện có đồng hồ giữa thanh đầu trang, khung chia đôi sát mép, tab Part và thanh điều hướng Reading của Part hiện tại. Ô câu đã trả lời có nền xanh, dấu chấm hổ phách đánh dấu xem lại và có thể xuất hiện trên cả câu đã trả lời. Writing hiển thị tiến độ so với số từ tối thiểu.

Bố cục được kiểm tra từ 1280 × 720. Kéo thanh chia hoặc dùng phím mũi tên khi thanh chia có focus. Tab Part hỗ trợ phím mũi tên, Home và End. Khi chiều rộng dưới 1024 px, phòng thi hiển thị hướng dẫn dùng máy tính và giữ bản làm bài trong phiên đang mở.

Đồng hồ và nộp bài dùng trạng thái trong phiên trình duyệt. Đồng hồ dừng ở 00:00 và bản demo vẫn cho phép nộp thủ công. Writing đếm các cụm ký tự phân tách bằng khoảng trắng và cho phép nộp dưới 250 từ sau khi cảnh báo.

### Tự lưu trên máy (Spike T-023)

Mỗi thay đổi được ghi vào IndexedDB (key tách theo org/user/attempt/câu) và đồng bộ nền tới một server giả theo giao thức API-29 (`storage/mockSyncTransport.ts`). Tải lại trang thì bài làm và cờ "Xem lại" được khôi phục. Mất mạng vẫn làm bài được, thanh trên hiện "Lưu trên máy" kèm banner offline, có mạng lại thì tự đồng bộ. Thêm `?debug=autosave` vào đường dẫn để mở bảng đo (thời gian ghi, số change chờ gửi, nút giả lập mất mạng). Quyết định kỹ thuật và kết quả đo: [`spike-autosave-adr.md`](../specs/005-exam-room-ui/spike-autosave-adr.md).

Sprint 2 sẽ thay server giả bằng API-28 (khôi phục Attempt, mốc giờ server), API-29 (đồng bộ), API-30 (nộp) và API-31 (trạng thái); đồng hồ theo giờ server, khóa nhập liệu khi hết giờ, ân hạn, Service Worker và yêu cầu đăng nhập lại theo thời lượng phiên thuộc tích hợp Sprint 2.

## Triển khai Vercel

`vercel.json` chuyển `/api/*` sang backend Railway để trình duyệt gọi API cùng origin (cookie `SameSite=Lax`, kiểm tra `Origin` chính xác theo API contract v1.1 §2). Trước khi deploy, thay `RAILWAY_BACKEND_URL_PLACEHOLDER.up.railway.app` bằng domain backend thật và đặt `CORS_ORIGIN` của backend bằng domain Vercel.
