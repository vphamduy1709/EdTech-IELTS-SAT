# Hợp đồng JSON lớp học — T-016 / T-017

> **Đã thay thế (01/12/2026):** code T-016/T-017 đã được sửa theo [API contract v1.1.1](<Overall Design/API contract/03-api-contract-v1.1.md>). Tài liệu và file OpenAPI snapshot dưới đây chỉ ghi lại hành vi code trước ngày đó, không dùng làm hợp đồng.

**Phiên bản 0.2.0 · 30/11/2026 · Backend `9d5836c`, merge main `68716cf`.**

Tài liệu và [OpenAPI 3.1](classroom-api.openapi.json) mô tả backend hiện có để nối T-017. Các đề xuất CLS-C01–CLS-C08 của bản 0.1.0 đã được thay bằng cấu trúc thực tế. Đây là snapshot implementation, không phải phê duyệt thay đổi [quy ước API đã chốt](overall-design.md#31-common-conventions). Khoảng thiếu so với baseline nằm ở cuối tài liệu.

**Đối chiếu main `6e56c3c` trước khi mở PR ngày 01/12/2026:** repo đã bổ sung [hợp đồng chính thức v1.1](<Overall Design/API contract/03-api-contract-v1.1.md>) và [OpenAPI YAML chính thức](<Overall Design/API contract/03-api-contract-v1.1.openapi.yaml>). Hai tài liệu này là nguồn thiết kế; snapshot JSON trong file này chỉ ghi nhận code T-016 hiện tại. Những khác biệt bên dưới cần được nhóm giải quyết trước khi merge, không được coi snapshot là thay thế hợp đồng chính thức.

Nguồn: `backend/src/modules/classroom/classroom.schema.ts`, `classroom.routes.ts`, `classroom.service.ts`, `classroom.policy.ts`; AUTH dùng `backend/src/modules/auth/session.ts`, `frontend/src/lib/api-client.ts`.

## Gọi API và xác thực

- Base path `/api/v1`, frontend gọi **cùng origin** bằng API client chung. Vite proxy `/api` tới `http://localhost:4000`. Origin của browser mutation phải khớp chính xác `CORS_ORIGIN`.
- Cookie **`sid`**, HttpOnly, SameSite=Lax, Secure ở production, TTL24h. Fetch dùng `credentials: "include"`; JavaScript không đọc/tạo token. AuthProvider giữ thông tin hiển thị; server kiểm tra quyền thật.
- Production cần proxy `/api` sang backend. Vercel hiện chỉ có SPA fallback; chưa đủ để xác nhận staging gọi API được.
- JSON camelCase. Thành công `{data: ...}`; API-05/12 có `pagination` cùng cấp. API-13 trả `204` không body. API-15 hiện **không phân trang**.
- Lỗi `{error: {code, message, details: [{pointer, message}]}}`. Ví dụ pointer `/name` để gắn lỗi vào form; giữ dữ liệu khi lưu lỗi.
- Field lạ trong body bị từ chối. UUID sai/resource ngoài scope trả `404`. Validator chấp nhận ISO có Z hoặc offset; frontend gửi UTC bằng `toISOString()`, hiển thị giờ cục bộ.

## DTO trả về

| Kiểu | Các trường |
| --- | --- |
| Classroom | `id`, `name`, `description: string/null`, `targetBand: number/null`, `status: active/archived`, `archivedAt: date-time/null`, `createdAt`, `updatedAt`. Không có object teacher. |
| TeacherClass | Classroom và `joinCode` 6 ký tự. Student không nhận joinCode. |
| JoinPreview | `classId`, `className`, `teacherName`. Không có alreadyEnrolled hay object class/teacher. |
| JoinResult | `classId`, `created: boolean`, `alreadyJoined: boolean`. Không kèm lớp/enrollment. |
| StudentRosterItem | `studentId`, `fullName`, `email`, `joinedAt`. Chỉ owner Teacher được xem. |
| ClassSession | `id`, `classId`, `title: string/null`, `startsAt`, `endsAt`, `meetingUrl`, `createdBy`, `createdAt`, `updatedAt`. |
| UpcomingSession | `id`, `classId`, **`className`**, `title: string/null`, `startsAt`, `endsAt`, `meetingUrl`. Không có class lồng nhau/audit. |
| Pagination | `page`, `pageSize`, `total`. Mặc định 1/50, pageSize tối đa 100. |

ID dùng UUID, ngày giờ response dùng ISO date-time.

## Endpoint API-04–15

| API | Method/path sau /api/v1 | Request | Thành công |
| --- | --- | --- | --- |
| API-04 | POST /classes | CreateClassInput | 201, TeacherClass |
| API-05 | GET /classes | page, pageSize; Teacher có thể thêm status=active/archived | 200, Classroom[] + pagination |
| API-06 | GET /classes/{classId} | UUID | 200, Classroom theo vai trò |
| API-07 | PATCH /classes/{classId} | UpdateClassInput, ít nhất một field | 200, TeacherClass |
| API-08 | POST /classes/{classId}/archive | Không body | 200, TeacherClass; archived gọi lại vẫn 200 |
| API-09 | POST /classes/{classId}/join-code | Không body | 200, **toàn bộ TeacherClass**; archived trả 409 |
| API-10 | POST /classes/join-preview | {joinCode} | 200, JoinPreview |
| API-11 | POST /classes/join | {joinCode} | 201 mới/khôi phục; 200 đã tham gia; JoinResult |
| API-12 | GET /classes/{classId}/students | page, pageSize | 200, StudentRosterItem[] + pagination |
| API-13 | DELETE /classes/{classId}/students/{studentId} | Không body | 204 rỗng; xóa lại trả 404 |
| API-14 | POST /classes/{classId}/sessions | CreateSessionInput | 201, ClassSession |
| API-15 | GET /class-sessions/upcoming | Không xử lý query phân trang | 200, UpcomingSession[] |

Các DTO đều nằm trong `data`, pagination cùng cấp bên ngoài data.

**CreateClassInput:** name bắt buộc, trim, 1–100 ký tự; description tùy chọn, trim, tối đa 1.000, **không nhận null khi tạo**; targetBand tùy chọn, null hoặc số 0–9 theo bước 0.5. UI đổi band chuỗi thành number/null trước khi gửi.

**UpdateClassInput:** các field trên tùy chọn, cần ít nhất một field. Description được phép null khi sửa.

**CreateSessionInput:** title tùy chọn, trim, tối đa 200; startsAt/endsAt bắt buộc ISO date-time; meetingUrl bắt buộc HTTP/HTTPS tối đa 2.048. endsAt > startsAt; sai trả 422 tại /endsAt. Bỏ tên → response title null; UI hiển thị “Buổi học”.

**Join code:** body sau trim dài 1–16; service đổi chữ hoa và kiểm tra mã 6 ký tự/bảng chữ. Chuỗi trong giới hạn nhưng sai định dạng, không tồn tại, đã đổi, hoặc lớp archived →404 INVALID_JOIN_CODE. Rỗng/quá16/field lạ →422. UI hướng dẫn nhập 6 ký tự.

## Luồng Student và lịch

API-10 trả dữ liệu xác nhận:

```json
{
  "data": {
    "classId": "33333333-3333-4333-8333-333333333333",
    "className": "IELTS Reading A",
    "teacherName": "Cô Lan"
  }
}
```

Student xác nhận tên lớp/giáo viên trước API-11. Nếu lớp đã nằm trong danh sách Student vừa tải, UI thông báo đã tham gia và mở lớp. Nếu chưa thấy trong trang danh sách hiện tại, UI kiểm tra API-06: có quyền xem thì mở lớp; 404 thì hiển thị bước xác nhận tham gia; lỗi khác được báo để thử lại. API-11 vẫn kiểm tra lại trạng thái khi xác nhận: alreadyJoined=true → báo đã tham gia và mở lớp. Join thành công thì tải lại lớp/lịch. Backend kích hoạt lại enrollment cũ, giữ joinedAt, không tạo bản ghi thứ hai.

API-15 lấy **endsAt > now()**, gồm cả buổi đang diễn ra, của lớp active có enrollment removedAt=null; sort startsAt tăng dần. UI không tự lọc startsAt >= now(). Link mở tab mới với noopener noreferrer, chỉ HTTP/HTTPS được tạo liên kết.

API-05 Teacher mặc định có cả active/archived, sort createdAt giảm dần; Student chỉ nhận lớp active đang tham gia. API-12 chỉ nhận enrollment active, sort joinedAt tăng dần. Không giả định đã có khóa sort phụ theo id.

## Mã lỗi

| HTTP | Code | UI |
| --- | --- | --- |
| 401 | UNAUTHENTICATED | API client xóa phiên hiển thị; ProtectedRoute về login. |
| 403 | FORBIDDEN, ORIGIN_FORBIDDEN | Báo không có quyền/request không hợp lệ. |
| 404 | NOT_FOUND, INVALID_JOIN_CODE | Báo không tìm thấy/mã sai; không tiếp tục ghi danh. |
| 409 | CLASS_HAS_OPEN_WORK, STUDENT_HAS_OPEN_ATTEMPT, CLASS_ARCHIVED | Giữ trang và hiển thị lý do server từ chối. |
| 422 | VALIDATION_FAILED | Gắn details[].pointer vào field. |
| 400/413/500/503 | BAD_REQUEST, PAYLOAD_TOO_LARGE, INTERNAL, SERVICE_UNAVAILABLE | Báo lỗi; không tự retry mutation. |

## Khoảng thiếu so với baseline — cần review backend

1. **Idempotency:** baseline §3.1 bắt buộc Idempotency-Key cho API-04/09/14, cùng key khác payload →409. Backend chưa kiểm tra/lưu/replay. Frontend gửi key và khóa nút khi đang gửi; chưa bảo đảm idempotency phía server. OpenAPI snapshot ghi optional theo hành vi thực tế, không hủy yêu cầu baseline.
2. **API-15:** chưa phân trang theo quy ước list. Frontend đọc mảng thật, không tạo pagination giả.
3. **Cache-Control:** AUTH có no-store; CLS chưa có. Chưa đánh dấu yêu cầu này hoàn thành.
4. **Ports:** default hasOpenWork/hasOpenAttempt trả false, chờ T-020/T-027. Chặn archive/xóa khi còn bài đang làm chưa nối dữ liệu thật; test backend dùng port giả. Archive phải bao phủ cả Assignment chưa qua deadline và Attempt chưa đóng theo BR-CLS-02.
5. **“Sắp tới”:** code dùng buổi chưa kết thúc, bản đề xuất cũ dùng chưa bắt đầu. Cần nhóm xác nhận; T-017 giữ buổi đang diễn ra theo API hiện tại.

Những khoảng thiếu này không tự đổi baseline thành đã duyệt. Kết quả nằm trong [nhật ký T-017](../planning/t-017-updates.md).

## Đối chiếu OpenAPI chính thức mới trong main 6e56c3c

PR T-017 được mở ở trạng thái draft để review các khác biệt sau. Frontend hiện tương thích backend T-016; test local/schema snapshot không chứng minh đã tuân thủ OpenAPI chính thức.

| Phần | Hợp đồng chính thức v1.1 | Backend T-016 và frontend hiện tại |
| --- | --- | --- |
| Cookie | session | sid từ AUTH |
| ClassInput/ClassPatch | name tối đa255; description/targetBand bắt buộc khi tạo, không nullable | name tối đa100; description tối đa1.000, tùy chọn; targetBand có thể null; patch description nhận null |
| DTO lớp | teacherId bắt buộc; không có status/createdAt/updatedAt trong schema strict | Thiếu teacherId; có status/createdAt/updatedAt; description/targetBand có thể null |
| JoinCodeInput | {code}, sau trim dài1–32 | {joinCode}, sau trim dài1–16 |
| JoinPreview | {className,teacherName}, không cho field lạ | Có thêm classId; frontend dùng để mở lớp đã tham gia |
| JoinResult | 200 với {class,enrollmentId,alreadyJoined} | 201 mới/khôi phục, 200 đã tham gia; {classId,created,alreadyJoined} |
| Archive | 204, không body; archive chỉ đọc | 200, toàn bộ TeacherClass; backend vẫn nhận PATCH sau archive |
| Tạo lại mã | {joinCode} | Toàn bộ TeacherClass |
| Roster | Không có email trong schema strict | Có email, giao diện hiện hiển thị email |
| Xóa enrollment đã inactive | Gọi lại vẫn204 | Gọi lại trả404 |
| SessionInput/SessionView | Chỉ thời gian/link, không có title và audit trong wire | Input có title tùy chọn; output có title và audit ở API-14 |
| Upcoming | startsAt >= serverNow, SessionView[], có pagination | endsAt > now(), có className/title, không pagination |
| Error code | Ví dụ VALIDATION_ERROR, CSRF_REJECTED, CLASS_BUSY, ACTIVE_ATTEMPT_EXISTS, INTERNAL_ERROR | VALIDATION_FAILED, ORIGIN_FORBIDDEN, CLASS_HAS_OPEN_WORK, STUDENT_HAS_OPEN_ATTEMPT, INTERNAL |

Các điểm chung vẫn khớp: API-ID/method/path API-04..15, quyền server, band0–9 bước0.5, preview trước xác nhận, enrollment không trùng, URL HTTP/HTTPS và endsAt > startsAt. Idempotency, no-store, phân trang lịch và ports còn là khoảng thiếu như mục trên.

Nhóm cần chọn hướng sửa backend/frontend hoặc phê duyệt cập nhật hợp đồng qua quy trình SDD; PR này chưa tự quyết định hướng đó. Không đổi hợp đồng chính thức để làm test xanh.
