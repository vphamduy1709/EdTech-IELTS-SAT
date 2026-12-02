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

- Đã có: AUTH API-01..03, CLS API-04..15 và EXM API-18..23 theo [API contract](<../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md>); `Idempotency-Key` cho API-04/09/14/18 lưu ở bảng `idempotency_keys`; `audit_logs` cho API-09/13; `Cache-Control: no-store` cho mọi API.
- `band_scales`: đã seed bảng Academic Reading 40 câu; đề có số câu khác cần bảng riêng do nhóm xác nhận. Dockerfile không chạy seed, phải seed riêng lên Supabase.
- Chưa triển khai: `429 RATE_LIMITED` (nhóm chưa chốt ngưỡng). Ports chặn archive/xóa học sinh (`classroom/ports.ts`) vẫn trả `false` cho tới khi có T-020/T-027.
