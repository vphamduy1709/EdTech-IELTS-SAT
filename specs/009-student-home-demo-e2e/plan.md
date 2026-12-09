# Kế hoạch triển khai 009

## Staging và dữ liệu demo

Seed hiện tại trong [backend/prisma/seed.ts](../../backend/prisma/seed.ts) khởi tạo tổ chức và bảng quy đổi band. Giữ bước khởi tạo đó. Bổ sung lệnh seed demo riêng để việc nạp dữ liệu mẫu luôn là thao tác chủ động. Trước khi ghi, đối chiếu đích kết nối với cấu hình local hoặc staging đã cho phép. Dùng định danh ổn định và giao dịch Prisma cho các bản ghi liên quan để lần chạy lại sau lỗi cho kết quả nhất quán.

Tạo bài và lịch tương đối với ngày demo để học sinh luôn thấy mục sắp tới. Dành một học sinh chỉ thuộc lớp thứ nhất, đặt một bài và một buổi riêng ở lớp thứ hai để kiểm tra quyền. Trong [hướng dẫn E2E](../../e2e/README.md), ghi lệnh PowerShell, URL staging, vai trò và cách lấy thông tin đăng nhập. Cấp mật khẩu qua môi trường.

## Trang chủ và hợp đồng dữ liệu

1. React gọi `GET /api/v1/dashboard/student-home` (API-39) qua đường dẫn cùng origin. Trên staging, Vercel chuyển tiếp yêu cầu sang Railway để backend nhận cookie phiên.
2. Express xác định học sinh từ phiên. Module dashboard đọc bài giao và lịch qua giao diện của module assignment và classroom, áp dụng điều kiện ghi danh còn hiệu lực. Đối chiếu SEQ-18 và tái sử dụng quy tắc của API-15/25.
3. Khi thành công, đọc `data.dueAssignments` (mảng `StudentAssignment`) và `data.upcomingSessions` (mảng `SessionView`). Vẽ hai phần theo T-013. Dùng `canStartOrResume` từ server để điều khiển thao tác làm bài. Test trạng thái tải, lỗi, rỗng và trường hợp chỉ một mảng rỗng.
4. Khi đủ điều kiện làm phần SHOULD, Teacher gọi API-40 tại `GET /api/v1/classes/{classId}/dashboard` và API-42 tại `GET /api/v1/classes/{classId}/scores.csv`. Kiểm tra sở hữu lớp trên server cho cả hai đường dẫn.

[OpenAPI và kiểu phản hồi](<../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.openapi.yaml>) · [Sơ đồ tuần tự](<../../docs/architecture/Overall Design/sequence diagram/04-sequence-diagram-v1.1.md>)

Trang chủ dùng `/student` làm đích sau khi học sinh đăng nhập. Thao tác bắt đầu hoặc tiếp tục điều hướng đến trang chi tiết bài giao. Khi T-027/T-028 nối luồng thi thật, trang chi tiết xử lý bước mở phòng thi và backend cung cấp trạng thái attempt qua `AssignmentAttemptPort`.

## Kiểm thử và bàn giao

Vitest kiểm tra lọc dữ liệu theo học sinh, thứ tự hạn nộp, mảng rỗng và truy cập sai vai trò. Playwright kiểm tra TC-030 từ đăng nhập đến trang chủ với backend thật. Dùng dữ liệu độc lập cho các lượt thi E2E để một lần nộp bài không làm sai lần chạy tiếp theo. Tái sử dụng các test UC-04/UC-06 hiện có, bổ sung phần còn thiếu của Sprint 2.

Gắn mã yêu cầu và TC vào tên test, cập nhật `docs/planning/traceability.json` trong PR có test và chạy `node scripts/check-traceability.mjs`. Ghi kết quả chạy, môi trường, mã commit và bằng chứng lỗi vào sheet 09. Vũ review PR, CI xanh và kiểm chứng staging trước khi báo đạt mốc.
