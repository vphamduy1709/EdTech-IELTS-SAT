# Backend (`Node.js + Express + TypeScript + Prisma + Vitest`)

Thư mục mã nguồn phía server (deploy trên **Railway**, kết nối **Supabase PostgreSQL** qua **Prisma**, chạy local bằng **Docker Compose**), tổ chức theo domain/module nghiệp vụ khớp với `docs/architecture/overall-design.md` và `docs/architecture/database-design.md`.

## Cấu trúc dự kiến

- `prisma/`: `schema.prisma`, migrations và script seed dữ liệu demo.
- `src/modules/auth/`: Đăng ký, đăng nhập, phiên 24h (`HttpOnly` cookie), phân quyền server-side (`AUTH`).
- `src/modules/classroom/`: Quản lý lớp học, mã tham gia 6 ký tự, buổi học (`CLS`).
- `src/modules/exam/`: Soạn đề Reading (1–3 passages, 3 dạng câu hỏi) và Writing Task 2 (`EXM`).
- `src/modules/assignment/`: Giao bài, khung thời gian mở/đóng, trạng thái nộp bài (`ASG`).
- `src/modules/attempt/`: Phòng thi server-side clock, auto-save sync, grace period 30s, auto-submit (`TAKE`).
- `src/modules/grading/`: Chấm Reading tự động, chấm Writing 4 tiêu chí (TR, CC, LR, GRA), quy đổi band (`GRD`).
- `src/modules/dashboard/`: Tổng hợp trang chủ học sinh và thống kê (`DSH`).

## Trạng thái so với API contract v1.1.1 (01/12/2026)

- Đã có AUTH API-01..03, CLS API-04..15, EXM API-18..23 và ASG API-24..27 theo [API contract](<../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>). API-04/09/14/18/24 lưu `Idempotency-Key` trong bảng `idempotency_keys`. API-09/13 ghi `audit_logs`. API dùng `Cache-Control: no-store`.
- `band_scales`: đã seed bảng Academic Reading 40 câu và bảng Reading ngắn 13 câu (1 passage, khớp UC-04); đề có số câu khác cần bảng riêng do nhóm xác nhận. Dockerfile không chạy seed, phải seed riêng lên Supabase.
- ASG dùng giờ PostgreSQL cho danh sách và cổng thời gian. Lưu trữ lớp bị chặn khi còn bài giao chưa hết hạn. Dữ liệu lượt làm và kiểm tra Attempt đang mở sẽ được nối qua `AssignmentAttemptPort` ở T-027. Xem [plan F04](../specs/004-assignment/plan.md).
- H1 (T-027): đã có bảng `attempts`, `attempt_answers`, `grades`, `grade_items` (migration `20261210100000_attempts_and_grades`, DB Design §7–8). API-28..31 và job tự đóng bài chưa cài, theo dõi ở [spec 006](../specs/006-attempt-engine/tasks.md).
- `429 RATE_LIMITED` chờ nhóm chốt ngưỡng.

## Script dữ liệu demo (`T-038` / `NFR-DEP-01`)

Chạy lệnh sau để khởi tạo (hoặc cập nhật lại an toàn — idempotent) bộ dữ liệu demo gồm **1 giáo viên, 2 lớp, 15 học sinh, 3 đề thi** (2 đề Reading 13 câu + 1 đề Writing Task 2), lịch buổi học và bài giao:

```sh
npm --prefix backend run seed:demo
```

- **Tài khoản demo mặc định:**
  - Giáo viên: `teacher.demo@edtech.local`
  - Học sinh: `student01.demo@edtech.local` … `student15.demo@edtech.local`
  - Mật khẩu mặc định: `DemoPassword123!` (có thể ghi đè qua biến môi trường `DEMO_SEED_PASSWORD`).
- **Chạy trên staging (Supabase):** cung cấp `DATABASE_URL` và `DIRECT_URL` qua biến môi trường (không commit `.env`), chạy `npm --prefix backend run prisma:deploy` rồi `npm --prefix backend run seed:demo`.
