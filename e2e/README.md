# End-to-End Tests — Playwright

Các test chạy frontend build, Express và PostgreSQL ở viewport desktop 1280×720. Kịch bản giao bài, lượt thi, nộp bài, điểm và công bố Writing dùng API thật cùng dữ liệu kiểm thử riêng.

## Kịch bản

Mỗi file ứng với một Use Case: `tests/UC-<nn>-<mô-tả>.spec.ts`. UC-06 tách ba file để chạy song song. Test E2E đi qua cả luồng nên được mang nhiều TC; mã ghi dưới đây trùng với tag trên tiêu đề test.

- `tests/smoke.spec.ts`: trang chủ.
- `tests/UC-01-auth.spec.ts` (T-024):
  - **TC-001/070/071/072, FR-AUTH-01**: đăng ký Teacher/Student, kiểm tra validation giữ lại giá trị đã nhập khi sai mật khẩu hoặc trùng email (không phân biệt hoa/thường), điều hướng đúng vai trò và chặn truy cập chéo route.
  - **TC-002/074/075, FR-AUTH-02**: báo lỗi chung khi sai mật khẩu, đăng nhập giữ phiên sau reload, đăng xuất gọi `POST /api/v1/auth/logout` (`204`) xóa cookie và thu hồi phiên phía server (gửi lại cookie cũ nhận `401`), truy cập lại trang bảo vệ bị chuyển về `/login`.
  - **TC-083/089, FR-AUTH-04**: đóng form đăng nhập bằng Esc hoặc nút Back; xem trang giới thiệu và đăng ký ở màn hình rộng 375 px.
- `tests/UC-03-join-class.spec.ts`:
  - **TC-006/097/098/101, FR-CLS-02/03**: đăng nhập Teacher/Student, tạo lớp, xem trước tên lớp/giáo viên, chỉ join sau xác nhận, tạo lại mã, mã cũ hết hiệu lực, enrollment cũ vẫn giữ, tham gia lớp thứ hai và reload.
- `tests/UC-02-class-sessions.spec.ts`:
  - **TC-007/109/110, FR-CLS-05/06**: Teacher tạo lịch cho hai lớp, chặn giờ kết thúc không hợp lệ, Student thấy lịch của cả hai lớp theo thứ tự và mở được link. Chỉ website Meet bên ngoài được thay bằng HTML tĩnh để tránh truy cập dịch vụ thật.
- `tests/UC-05-assign-exam.spec.ts`:
  - **TC-012/014, FR-ASG-01/04**: Teacher giao một đề đã xuất bản, báo lỗi sai hạn nộp, thử lại bằng cùng `Idempotency-Key` khi rớt phản hồi và xem danh sách nộp, điểm nháp của Attempt thật.
  - **TC-013, FR-ASG-03**: Student ghi danh muộn, kiểm tra đủ năm trạng thái từ API thật sau khi tạo Attempt, nộp bài và công bố điểm; kiểm tra server chặn bắt đầu khi quá hạn.
- `tests/UC-07-grade-writing.spec.ts`:
  - **TC-018/027/029/185/188/211**: Student viết và nộp Writing trong phòng thi thật, đếm từ trực tiếp, thấy cảnh báo thiếu từ và kết quả chờ chấm; Teacher mở bài, nhập rubric, lưu nháp và công bố; Student nhận band và nhận xét sau công bố.
- `tests/UC-07-grading-context.spec.ts` (**TC-056**): Teacher thấy đề bài và số từ tối thiểu cạnh bài làm.
- `tests/UC-04-author-exam.spec.ts` (T-019):
  - **TC-008/118, FR-EXM-01/02**: Teacher tạo đề Reading, thêm passage giữ xuống dòng, form đổi theo dạng câu (TFNG có ô nhận định, biến thể và 3 nút đáp án, không còn lựa chọn A–D), câu mới lấy dạng câu liền trước, hỏi xác nhận khi đổi dạng câu đã có dữ liệu, đổi thứ tự thì số câu đánh lại, lưu nháp, reload và xuất bản.
  - **TC-010, FR-EXM-04** (phần giao diện): đề 13 câu seed qua API-18/21, câu 9 Điền từ chưa có đáp án → Xuất bản bị chặn, câu 9 được đánh dấu và cuộn tới, đề vẫn Nháp; bổ sung đáp án thì xuất bản được.
  - **TC-009/122/131, FR-EXM-03**: đề Writing mặc định 250 từ, chặn xuất bản khi đề bài rỗng, rồi xuất bản.
- `tests/UC-06-mock-room.spec.ts` (T-022, phòng thi dữ liệu giả, đăng nhập Student thật):
  - **TC-016/168/169, FR-TAKE-02/03/10**: kéo thanh chia, hai bên cuộn độc lập, thanh điều hướng câu có 3 trạng thái (đã trả lời, chưa trả lời, đánh dấu xem lại) và nhảy đúng câu.
  - **TC-018, FR-TAKE-05**: bộ đếm từ Writing cập nhật khi gõ bài.
  - **TC-185/186, FR-TAKE-08**: xác nhận hoặc hủy nộp bài mô phỏng.
- `tests/UC-08-view-result.spec.ts` (T-031/T-045, **TC-026/208**): Teacher tạo đề Reading 13 câu và giao bài, Student ghi danh, nộp bài qua API thật rồi mở trang kết quả; kiểm tra đáp án bị chặn khi đang làm bài, mở ngay sau khi nộp dù chưa tới deadline (`CR-11`) và người khác không xem được.
- `tests/UC-08-reading-review.spec.ts` (**TC-220**): Student xem lại câu trắc nghiệm bằng nhãn và nội dung lựa chọn, không thấy mã nội bộ.
- `tests/UC-06-sync-resume.spec.ts` (T-036): kiểm tra API-28/29/31 trên PostgreSQL thật. Học sinh gửi hai đợt, mỗi đợt 5 đáp án, rồi đăng nhập từ browser context khác để xác nhận khôi phục đúng lượt làm, 10 đáp án, cờ xem lại và thời điểm kết thúc do server cấp.
- `tests/UC-06-live-room.spec.ts` (T-045, **TC-017/019/020/021/022/158/178**): phòng thi thật kiểm tra đồng hồ server dù chỉnh giờ máy, cảnh báo 5 phút, lưu IndexedDB ≤ 1s và đồng bộ server ≤ 10s, tiếp tục làm khi offline, kết nối lại, reload, resume từ phiên thứ hai và giữ câu trả lời cập nhật mới nhất; kiểm tra xác nhận nộp, band và đường dẫn kết quả Reading.
- `tests/UC-09-student-home.spec.ts` (**TC-030**): trang chủ học sinh hiện bài sắp đến hạn và buổi học của lớp mình.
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

Chỉ chạy một Use Case hoặc mở report:

```powershell
npm --prefix e2e test -- tests/UC-03-join-class.spec.ts
npm --prefix e2e run report
```

`PLAYWRIGHT_BASE_URL` dành cho môi trường ngoài đã chuẩn bị sẵn frontend/API cùng origin; khi đặt biến này, Playwright không tự bật server. Người chạy chịu trách nhiệm chọn đúng môi trường kiểm thử và dữ liệu được phép tạo.

## CI và truy vết

Job E2E có PostgreSQL16 riêng, cài backend/frontend/e2e, generate Prisma, migrate, seed org mặc định, build hai ứng dụng rồi chạy Chromium + Firefox. Edge được kiểm tra local qua channel msedge, không tự cài Edge lên máy người dùng.

`test.describe` ghi `[UC][US][FR]`, từng `test` ghi `[TC-xxx][AC<n>-<US>]` theo [testing-guide](../docs/planning/testing-guide.md) và được đăng ký trong [traceability.json](../docs/planning/traceability.json). Quy trình nghiệm thu nằm ở [development-process](../docs/planning/development-process.md), checklist T-045 tại [uat-t045.md](../docs/planning/uat-t045.md).
