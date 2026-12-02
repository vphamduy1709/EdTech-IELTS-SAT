# Nhật ký cập nhật T-017 — Lớp học frontend

**Cập nhật 30/11–01/12/2026 (Asia/Saigon). Nhánh hiện tại: `feat/t-017-classroom-integration`. Main mới nhất đã nhập: `6e56c3c`; bản backend đã kiểm thử: T-016 `9d5836c` / main `68716cf`.**

## Bối cảnh và phạm vi

Sáng 30/11, khi main ở `4402b0d`, nhánh `feat/t-017-classroom-frontend` đã có ClassForm, SessionForm, UpcomingSessionsList, preview và 14 test component. Hợp đồng 0.1.0 là đề xuất CLS-C01–CLS-C08 vì backend lớp học khi đó còn khung. Sau khi main nhận T-014/T-015/T-016, Quân yêu cầu đồng bộ hợp đồng → viết API client → ghép Teacher/Student vào AUTH → kiểm thử TC-006/TC-007.

Đã tạo nhánh integration từ main mới, giữ nguyên phần việc trước đó. Hợp đồng cũ được thay bằng **snapshot implementation 0.2.0 có ghi rõ khoảng thiếu**; không tự coi cấu trúc đề xuất cũ là yêu cầu backend phải làm theo.

Phạm vi bám `specs/002-classroom`, FR-CLS-01..06, BR-CLS-01..08, UC-02/03; không triển khai nhận xét buổi học SHOULD hoặc dashboard T-032.

## 1. Đồng bộ hợp đồng JSON

| Nội dung cũ | Backend hiện tại / bản đã đồng bộ |
| --- | --- |
| Cookie session, gọi origin bằng VITE_API_URL | Cookie **sid**, gọi /api/v1 cùng origin qua proxy của Vite. |
| Preview có class/teacher lồng nhau và alreadyEnrolled | **{classId,className,teacherName}**. |
| Join trả lớp/enrollment và alreadyEnrolled | **{created,alreadyJoined,classId}**; 201 mới/khôi phục, 200 đã tham gia. |
| DTO lớp luôn có teacher | DTO lớp không có teacher; Teacher có thêm joinCode. |
| Tạo lại mã trả {classId,joinCode} | Trả toàn bộ TeacherClass. |
| Roster không có email | Có studentId,fullName,email,joinedAt. |
| Session bắt buộc title | title tùy chọn; response có thể null. API-14 còn có createdBy/createdAt/updatedAt. |
| Upcoming có class lồng nhau, chỉ buổi chưa bắt đầu | Có className trực tiếp; lấy endsAt > now(), gồm buổi đang diễn ra; chưa phân trang. |
| Band chưa giới hạn, description luôn nhận null | Band number/null 0–9 bước0.5; name≤100, description≤1.000; create không nhận description=null, patch nhận null. |
| Error code đề xuất | Dùng CLASS_HAS_OPEN_WORK, STUDENT_HAS_OPEN_ATTEMPT, CLASS_ARCHIVED và các code thực tế khác. |

File: [hợp đồng tiếng Việt](../architecture/classroom-api-contract.md), [OpenAPI](../architecture/classroom-api.openapi.json), [điểm đọc trong spec](../../specs/002-classroom/contracts/api.md). Đồng thời cập nhật docs index, overall-design và plan liên kết tới bản hiện hành. OpenAPI có 12 operation / 10 path / 23 schema.

## 2. API client và giao diện

- [classroom.api.ts](../../frontend/src/features/classroom/classroom.api.ts) có đủ API-04..15, DTO TypeScript và ánh xạ response thực tế.
- [API client chung](../../frontend/src/lib/api-client.ts) bổ sung apiRequest giữ nguyên envelope/pagination và hỗ trợ headers. apiFetch vẫn trả data để AUTH tương thích; 204 không parse JSON, 401 vẫn xóa phiên qua AuthProvider.
- API-04/09/14 gửi Idempotency-Key theo baseline. Không tự retry mutation; backend hiện chưa bảo đảm replay key.
- [TeacherClassesPage](../../frontend/src/features/classroom/TeacherClassesPage.tsx): danh sách có phân trang/lọc status, tạo và mở chi tiết lớp, sửa/archive, copy/tạo lại mã có xác nhận, roster phân trang, xác nhận trước khi xóa, hiển thị lỗi409 và tạo buổi học.
- [StudentClassesPage](../../frontend/src/features/classroom/StudentClassesPage.tsx): preview tên lớp/giáo viên → xác nhận join, tham gia nhiều lớp, mở chi tiết và xem lịch. Nếu lớp không nằm trên trang danh sách hiện tại, kiểm tra API-06 để nhận diện đã tham gia; không ghi danh lại. Khi mã đổi/404 lúc xác nhận, bỏ preview cũ để xem trước lại.
- Route thật: **/teacher/classes**, **/student/classes**, chi tiết thêm **/:classId**. Đăng nhập/đăng ký điều hướng qua trang chủ vai trò tới các route này; dùng ProtectedRoute và AppLayout hiện có.
- ClassForm kiểm tra band0–9 bước0.5, giới hạn chiều dài; page đổi band chuỗi thành number/null. Lỗi422 từ server được gắn vào ô nhập.
- SessionForm cho phép bỏ title, giới hạn title/URL, kiểm tra thời gian/link, chuyển giờ thiết bị thành UTC trước khi gửi. Lịch có tên dự phòng khi title=null, giữ buổi đang diễn ra, chỉ tạo link HTTP/HTTPS với noopener noreferrer.
- useResource bỏ phản hồi cũ khi đổi lớp/page/unmount, có loading/error/empty/retry. Không dùng dữ liệu mẫu làm fallback nếu API lỗi.
- /previews/classroom.html vẫn là demo dữ liệu mẫu; không dùng để nghiệm thu kết nối API.

## 3. Kiểm thử đã chạy local ngày 01/12/2026

| Kiểm tra | Kết quả |
| --- | --- |
| Frontend ESLint và TypeScript/Vite build | Đạt |
| TypeScript strict cho ba file test classroom và config/test Playwright | Đạt; kiểm tra riêng vì Vite build không biên dịch file test |
| Frontend Vitest | **51/51 test đạt**, gồm 22 form/lịch, 7 API, 11 page và 11 test AUTH/App hiện có |
| Frontend coverage | Statements/lines **96,32%**; riêng classroom **96,26%**, branches **84,93%** |
| Backend Prisma validate, generate, migrate; lint/build | Đạt |
| Backend Vitest trên DB riêng | **42/42 test đạt**, coverage classroom statements/lines **93,54%**, branches **79,04%** |
| TC-006 và TC-007 + smoke trên Chromium/Firefox/Edge | **9/9 lượt đạt**, viewport1280×720; lần xác nhận cuối 27,6giây |
| OpenAPI Redocly1.34.5 (minimal) | Đạt, không cảnh báo lint |
| Đối chiếu schema/registry/ví dụ | Khớp12 endpoint, 12 ví dụJSON, 15 kiểm tra biên/cấu trúc |
| Đối chiếu schema với API + PostgreSQL thật | **15 response đạt**, đi qua đủ12 endpoint, gồm projection Teacher/Student, join mới/đã tham gia và204 |
| Kiểm tra truy vết và diff | Đạt:37 test case, 10 file test; Sprint1 có6 implemented/10 pending. git diff --check không có lỗi whitespace. |

Frontend tests kiểm tra xác nhận trước mutation, lỗi409 không mất roster, band gửi kiểu số, title trống, lỗi422 theo field, pagination, mã đổi giữa preview/join, membership nằm ngoài trang hiện tại, retry lỗi tải và phản hồi detail cũ.

TC-006 dùng Teacher/Student đăng nhập thật, tạo lớp, xác nhận tham gia, tạo lại mã, mã cũ không dùng được, enrollment cũ giữ và tham gia thêm lớp/reload. TC-007 tạo lịch hai lớp, chặn giờ sai, kiểm tra lịch cả hai và click mở link. **Không mock API ứng dụng**; chỉ website Meet bên ngoài được thay bằng HTML để kiểm tra mở URL.

Đã xem ảnh layout Teacher và Student do Playwright chụp ở1280×720: không thấy chữ/form tràn hoặc che nhau. Ảnh nằm trong e2e/test-results (gitignore); việc kiểm tra này **chưa thay thế phê duyệt wireframe T-013**.

## 4. Môi trường kiểm thử và CI

Máy chưa có Docker/PostgreSQL khả dụng nên đã tải PostgreSQL16 portable vào `D:\SE project\.tools\postgres16`, chỉ lắng nghe127.0.0.1:55432. Hai database riêng:

- `edtech_ielts_t017_e2e`: dữ liệu ngẫu nhiên của E2E/kiểm tra hợp đồng.
- `edtech_ielts_t017_test`: Vitest backend có TRUNCATE, chỉ chạy trên database tạm này.

Không chỉnh nội dung .env, không đọc/ghi Supabase hoặc database dự án. Node22 và công cụ kiểm tra hợp đồng cũng nằm trong .tools ngoài repo. PostgreSQL và browser cần chạy ngoài sandbox Windows do lỗi restricted token/browser launch; đây là hạn chế môi trường chạy agent.

E2E config tự bật backend4000 + frontend preview4173, đặt CORS_ORIGIN đúng origin test, không tái sử dụng server dev. CI E2E được bổ sung PostgreSQL16, install/build backend, Prisma generate/migrate/seed và chạy Chromium+Firefox; Edge có thể bật local qua PLAYWRIGHT_EDGE=1. Không bỏ gate/test hoặc giảm retry/secret-scan.

Hướng dẫn đầy đủ ở [e2e/README](../../e2e/README.md); mở giao diện dev ở [frontend/README](../../frontend/README.md).

## 5. Trạng thái và phần còn cần review

T009–T012 được đánh dấu hoàn thành ở mức **triển khai và kiểm chứng local**. Registry TC-006/TC-007 ghi implemented kèm e2e/tests/classroom.spec.ts. Chưa tự đổi Google Sheet, Acceptance Status hoặc toàn bộ T-017 thành Done.

Những việc cần nhóm review trước nghiệm thu:

1. Backend còn thiếu idempotency thật cho API-04/09/14; API-15 chưa phân trang; CLS chưa no-store. Frontend hiện tương thích code thực tế và giữ các yêu cầu baseline trong tài liệu.
2. Port chặn archive/remove vẫn mặc định false, chờ Assignment/Attempt; cần bảo đảm archive chặn cả Attempt mở và Assignment chưa qua deadline.
3. Nhóm xác nhận cách hiểu lịch “sắp tới” có gồm buổi đang diễn ra như backend hiện tại.
4. Chưa tìm thấy wireframe CLS đã được duyệt trong repo để đối chiếu T-013.
5. Vercel hiện chỉ có SPA fallback; cần proxy /api tới URL Railway thực tế và kiểm chứng staging/cookie/Origin.
6. Bàn giao bằng commit/push và PR theo yêu cầu của Quân; kết quả CI GitHub và peer review được theo dõi trên PR, tách với các kết quả local ở trên.

Các test local không chứng minh các khoảng thiếu trên đã được xử lý. Bản cũ0.1.0 đã qua53 ví dụ schema ở thời điểm sáng30/11 nhưng không phản ánh backend mới; chỉ dùng số kiểm tra0.2.0 bên trên cho lần bàn giao này.

## 6. Đồng bộ main trước khi commit/push mở PR ngày 01/12/2026

- Fetch phát hiện main mới `6e56c3c` (Add sufficient document for overall design), bổ sung tài liệu API/sequence/architecture. Đã fast-forward vào nhánh integration, giữ nguyên toàn bộ phần T-017. Commit upstream không đổi code ứng dụng hoặc dependency.
- Đã đọc phần CLS và conventions/schema catalog trong hợp đồng/OpenAPI chính thức mới. Bản này khác backend đang chạy ở cookie session/sid, code/joinCode, DTO lớp, join result, archive204/200, roster email và session/lịch. Bảng đối chiếu nằm ở cuối [hợp đồng snapshot](../architecture/classroom-api-contract.md).
- Snapshot0.2.0 chỉ ghi hành vi implementation, không được dùng thay OpenAPI chính thức. Các test local xác nhận tương thích T-016, chưa chứng minh tuân thủ hợp đồng chính thức mới.
- PR được mở draft để nhóm review các khác biệt và thống nhất hướng sửa trước khi merge. Không tự đổi backend, wire contract chính thức hoặc tiêu chí nghiệm thu trong bước commit/push này.

## 7. Cập nhật 01/12/2026 — sửa code theo API contract v1.1.1

Theo quyết định của nhóm, code T-016/T-017 được sửa theo hợp đồng chính thức thay vì giữ snapshot 0.2.0 (nhánh `fix/sprint1-contract-alignment`):

- Cookie `session`; role `TEACHER`/`STUDENT`; `AuthResult = { user, expiresAt }`; mã lỗi và `details[].path` theo contract.
- DTO lớp có `teacherId`, không có `status`; trạng thái lưu trữ dựa vào `archivedAt`. API-08/13 trả 204; API-09 trả `{ joinCode }`; API-10/11 dùng `{ code }` và trả `JoinPreview`/`JoinResult` của contract; roster không trả email.
- API-04/09/14 lưu `Idempotency-Key` ở bảng `idempotency_keys`; API-09/13 ghi `audit_logs`; mọi API có `Cache-Control: no-store`.
- Bổ sung contract v1.1.1: `SessionView.className`, API-15 `endsAt > now` có phân trang, API-06 trả `sessions` cho Teacher owner.
- Frontend bỏ ô tên buổi học và bộ lọc trạng thái lớp (không có trong contract); Student xác nhận tham gia rồi mới nhận thông báo "đã tham gia" từ API-11 (UC-03 luồng 2b).
- Chưa triển khai: `429 RATE_LIMITED` (chưa có ngưỡng); ports chặn archive/xóa vẫn chờ T-020/T-027.
