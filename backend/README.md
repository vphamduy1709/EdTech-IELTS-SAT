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
- ATT (T-027, T-029): đã có API-28 (bắt đầu/tiếp tục), API-29 (đồng bộ nền, LWW từng câu), API-30 (nộp bài), API-31 (trạng thái) và job tự đóng bài sau 30 giây ân hạn (chạy từ `server.ts`). Giờ lấy từ PostgreSQL; client chỉ gửi `anchorToken` đã ký + `elapsedMs`. API-29 nhận gói tới `closeAt` (= `endsAt` + 30 giây), chỉ ghi change có `clientTs < endsAt`; gửi lại cùng `operationKey` không ghi lại mà trả outcome cũ với `canonical`/anchor mới. Nộp đề Reading chấm ngay bằng hàm `H2` (`grading/reading-grade.service.ts`); đề chưa khóa hoặc chưa gắn bảng band thì trả `503` và không nộp. Xem [spec 006](../specs/006-attempt-engine/plan.md).

- GRD gợi ý AI (T-039, SHOULD): đã có API-37/38 và worker `ai_jobs`, mặc định tắt. Xem mục dưới.

### Dashboard lớp và CSV (`FEATURE_CLASS_DASHBOARD`)

Bật `FEATURE_CLASS_DASHBOARD=true` trên backend để dùng API-40 và API-42. Cờ mặc định tắt. Chỉ giáo viên sở hữu lớp được gọi hai endpoint.

- `GET /api/v1/classes/{classId}/dashboard` trả số đủ điều kiện, số đã nộp, tỷ lệ nộp và band trung bình theo bài giao. Mẫu số lấy theo ASM-14, gồm học sinh còn ghi danh hoặc đã nộp bài đó. Chỉ band đã công khai được tính vào trung bình.
- `GET /api/v1/classes/{classId}/scores.csv` trả tệp UTF-8 với các cột `assignmentId,studentId,fullName,skill,submittedAt,band`. Ô điểm để trống khi chưa có điểm công khai.

[Hợp đồng API-40 và API-42](<../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.md#api-40--get-apiv1classesclassiddashboard--getclassdashboard-should>)

### Gợi ý AI (`FEATURE_AI_SUGGEST`)

API-37 chỉ tạo job; worker trong `server.ts` gọi LLM ngoài request, hạn 90 giây tính từ lúc tiếp nhận, tối đa 3 lần gọi. Kết quả chỉ nằm trong `ai_jobs.result`, không ghi vào bản chấm.

| Biến | Giá trị |
| --- | --- |
| `FEATURE_AI_SUGGEST` | `true` để bật; khác `true` thì API-37/38 trả `404 FEATURE_DISABLED` |
| `AI_PROVIDER` | `gemini` hoặc `mock` (nhận xét ghi rõ "[Giả lập]"). Thiếu thì job báo `AI_UNAVAILABLE` |
| `GEMINI_API_KEY` | Tạo ở Google AI Studio; chỉ đặt trong `.env` local / Railway |
| `AI_MODEL` | Mặc định `gemini-4-hydrogen` |
| `AI_PRICE_INPUT_PER_MTOK`, `AI_PRICE_OUTPUT_PER_MTOK` | Gói miễn phí để `0`. Nếu bật billing phải đặt giá thật, nếu không trần 10 USD không có tác dụng |

Dùng gói miễn phí thì **không bật billing** cho project Gemini và **chỉ gửi bài luận mẫu**: Google có thể dùng và đọc nội dung gửi lên gói này, và điều khoản không cho ứng dụng hướng tới người dưới 18 tuổi. Chỉ bật cờ cho tài khoản demo.

Đổi `SYSTEM_PROMPT` hoặc schema thì phải tăng `PROMPT_VERSION` trong `src/modules/grading/ai/ai.provider.ts`.

### Khóa ký anchorToken (`ANCHOR_SIGNING_SECRET`)

Production thiếu khóa (hoặc khóa ngắn hơn 32 byte) vẫn khởi động, ghi lỗi `[config]` vào log, và chỉ API phòng thi (API-28..31) trả `503` cho tới khi đặt biến. Local/test tự sinh khóa tạm (token mất hiệu lực khi khởi động lại). Tạo khóa: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.

Đổi khóa trên Railway mà không làm hỏng bài đang thi (spec 006 `D-A2`):

1. Đặt `ANCHOR_SIGNING_SECRET_PREVIOUS` = khóa đang dùng, `ANCHOR_SIGNING_SECRET` = khóa mới, rồi deploy. Token cũ vẫn được kiểm bằng khóa cũ, token mới ký bằng khóa mới.
2. Chờ tới khi mọi Attempt bắt đầu trước lúc đổi đã qua `endsAt + 30s` (tối đa thời lượng dài nhất của bài giao + 30 giây).
3. Xóa `ANCHOR_SIGNING_SECRET_PREVIOUS` và deploy lại.

Không đưa khóa vào repo, log hay `.env.example`.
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
