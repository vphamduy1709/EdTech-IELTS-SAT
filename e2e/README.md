# End-to-End Tests — Playwright

Các test chạy frontend build, Express và PostgreSQL ở viewport desktop 1280×720. Kịch bản giao bài dùng dữ liệu kiểm thử cho các thông tin lượt làm và điểm còn phụ thuộc Sprint 2.

## Kịch bản

- `tests/smoke.spec.ts`: trang chủ.
- `tests/auth.spec.ts` (T-024):
  - **FR-AUTH-01**: đăng ký Teacher/Student, kiểm tra validation giữ lại giá trị đã nhập khi sai mật khẩu hoặc trùng email (không phân biệt hoa/thường), điều hướng đúng vai trò và chặn truy cập chéo route.
  - **TC-002, FR-AUTH-02**: báo lỗi chung khi sai mật khẩu, đăng nhập giữ phiên sau reload, đăng xuất gọi `POST /api/v1/auth/logout` (`204`) xóa cookie và thu hồi phiên phía server (gửi lại cookie cũ nhận `401`), truy cập lại trang bảo vệ bị chuyển về `/login`.
- `tests/classroom.spec.ts`:
  - **TC-006, FR-CLS-02/03**: đăng nhập Teacher/Student, tạo lớp, xem trước tên lớp/giáo viên, chỉ join sau xác nhận, tạo lại mã, mã cũ hết hiệu lực, enrollment cũ vẫn giữ, tham gia lớp thứ hai và reload.
  - **TC-007, FR-CLS-05/06**: Teacher tạo lịch cho hai lớp, chặn giờ kết thúc không hợp lệ, Student thấy lịch của cả hai lớp theo thứ tự và mở được link. Chỉ website Meet bên ngoài được thay bằng HTML tĩnh để tránh truy cập dịch vụ thật.
- `tests/assignment.spec.ts`:
  - Teacher giao một đề đã xuất bản, báo lỗi sai hạn nộp, thử lại bằng cùng `Idempotency-Key` khi rớt phản hồi và xem danh sách nộp.
  - **TC-013, FR-ASG-03**: Student ghi danh muộn và kiểm tra đủ năm trạng thái. Giờ mở, quá hạn và bài đang mở dùng API thật. Test bổ sung các trường về lượt làm cho hai trạng thái Đã nộp và Đã chấm vào phản hồi API thật, vì T-027 chưa lưu Attempt. Bảng nộp của Teacher cũng áp dụng cách này để kiểm tra cách hiển thị điểm nháp.
- `tests/exam-authoring.spec.ts` (T-019):
  - **TC-008, FR-EXM-01/02**: Teacher tạo đề Reading, thêm passage giữ xuống dòng, form đổi theo dạng câu (TFNG có ô nhận định, biến thể và 3 nút đáp án, không còn lựa chọn A–D), câu mới lấy dạng câu liền trước, hỏi xác nhận khi đổi dạng câu đã có dữ liệu, đổi thứ tự thì số câu đánh lại, lưu nháp, reload và xuất bản.
  - **TC-010, FR-EXM-04** (phần giao diện): đề 13 câu seed qua API-18/21, câu 9 Điền từ chưa có đáp án → Xuất bản bị chặn, câu 9 được đánh dấu và cuộn tới, đề vẫn Nháp; bổ sung đáp án thì xuất bản được.
  - **TC-009, FR-EXM-03**: đề Writing mặc định 250 từ, chặn xuất bản khi đề bài rỗng, rồi xuất bản.
- `tests/exam-room.spec.ts` (T-022, phòng thi dữ liệu giả, đăng nhập Student thật):
  - **TC-016, FR-TAKE-02/03/10**: kéo thanh chia, hai bên cuộn độc lập, thanh điều hướng câu có 3 trạng thái (đã trả lời, chưa trả lời, đánh dấu xem lại) và nhảy đúng câu.
  - **TC-018, FR-TAKE-05**: bộ đếm từ Writing cập nhật khi gõ bài.
  - Xác nhận hoặc hủy nộp bài mô phỏng.
- `tests/student-result.spec.ts` (T-031): Teacher tạo đề Reading 13 câu và giao bài, Student ghi danh, nộp bài qua API thật rồi mở trực tiếp trang kết quả; kiểm tra điểm tổng hợp và API-36 vẫn khóa review trước hạn server.
- `tests/attempt-sync.spec.ts` (T-036): kiểm tra API-28/29/31 trên PostgreSQL thật. Học sinh gửi hai đợt, mỗi đợt 5 đáp án, rồi đăng nhập từ browser context khác để xác nhận khôi phục đúng lượt làm, 10 đáp án, cờ xem lại và thời điểm kết thúc do server cấp. Các mốc IndexedDB, mất mạng và đồng hồ hiển thị được nghiệm thu khi T-028 nối phòng thi với API.
- **TC-027, FR-GRD-02/03** trong `tests/assignment.spec.ts`: giáo viên mở bài Writing đã nộp, kiểm tra bài và số từ, nhập rubric 4 tiêu chí, lưu nháp và công bố qua backend thật.
- **TC-037, FR-DSH-02/04, NFR-PERF-04** trong `tests/class-dashboard.spec.ts`: mở tab Thống kê của lớp có 50 học sinh và 20 bài giao, đo thời gian hiển thị và đọc tệp CSV tải từ trình duyệt. Xác nhận điểm đã công bố xuất hiện và điểm nháp được để trống.
- Mỗi test tạo tài khoản/email riêng và đóng browser context sau khi chạy; không TRUNCATE, không dựa vào tài khoản có sẵn.
- TC-007 lưu ảnh `teacher-class.png`, `student-classes.png` trong `test-results/` để kiểm tra layout. Đây là output bị gitignore, không phải wireframe đã được nhóm duyệt.

## Chạy trên Windows PowerShell

Từ gốc repo, cài dependency đúng lockfile và browser:

```powershell
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix e2e ci
npm --prefix e2e exec -- playwright install chromium firefox
```

Dùng **database E2E riêng**. Ví dụ PostgreSQL local theo Docker Compose:

```powershell
docker compose up -d db
# Tạo một lần; nếu database đã tồn tại thì bỏ qua dòng CREATE DATABASE.
docker compose exec -T db psql -U postgres -d postgres -c "CREATE DATABASE edtech_ielts_e2e;"
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/edtech_ielts_e2e?schema=public"
$env:DIRECT_URL = $env:DATABASE_URL
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:deploy
Push-Location backend
npm exec -- prisma db seed
Pop-Location
npm --prefix backend run build
$env:FEATURE_CLASS_DASHBOARD = "true"
$env:VITE_FEATURE_CLASS_DASHBOARD = "true"
npm --prefix frontend run build
npm --prefix e2e test
```

Có PostgreSQL đang chạy bằng cách khác thì thay hai URL bằng database kiểm thử tương ứng; không cần Docker trong chính test. Trong lần kiểm tra T-017, máy Windows chưa có Docker nên dùng PostgreSQL 16 tạm tại `D:\SE project\.tools\postgres16`, chỉ nghe `127.0.0.1:55432`, database `edtech_ielts_t017_e2e`. Không dùng Supabase/staging để chạy suite local.

Playwright tự bật backend tại port4000 và frontend preview tại port4173. Tắt server đang chiếm hai port này trước khi test. `reuseExistingServer: false` giúp tránh nối nhầm server dev dùng database khác; backend nhận `CORS_ORIGIN=http://127.0.0.1:4173` từ config và Vite preview kế thừa proxy /api.

Mặc định chạy Chromium và Firefox, tối đa hai worker. Kiểm tra Edge đã cài trên Windows:

```powershell
$env:PLAYWRIGHT_EDGE = "1"
npm --prefix e2e test
Remove-Item Env:PLAYWRIGHT_EDGE
```

Chỉ chạy classroom hoặc mở report:

```powershell
npm --prefix e2e test -- tests/classroom.spec.ts
npm --prefix e2e run report
```

`PLAYWRIGHT_BASE_URL` dành cho môi trường ngoài đã chuẩn bị sẵn frontend/API cùng origin; khi đặt biến này, Playwright không tự bật server. Người chạy chịu trách nhiệm chọn đúng môi trường kiểm thử và dữ liệu được phép tạo.

## CI và truy vết

Job E2E có PostgreSQL16 riêng, cài backend/frontend/e2e, generate Prisma, migrate, seed org mặc định, build hai ứng dụng rồi chạy Chromium + Firefox. Edge được kiểm tra local qua channel msedge, không tự cài Edge lên máy người dùng.
CI bật hai cờ dashboard trong job E2E để TC-037 có thể mở màn và tải CSV.

Test có tag [FR-*][TC-xxx]. TC-006, TC-007 và TC-013 được đăng ký trong [traceability.json](../docs/planning/traceability.json). Quy trình nghiệm thu nằm ở [development-process](../docs/planning/development-process.md).
