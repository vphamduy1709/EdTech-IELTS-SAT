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
