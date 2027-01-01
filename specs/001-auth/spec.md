# Feature Specification: Authentication, Session & Server-Side RBAC (F01)

**Feature Branch**: `001-auth`
**Created**: 2026-11-29
**Status**: Approved for Sprint 1
**Sprint Tasks**: `T-014` (AUTH Backend — Quang), `T-015` (AUTH Frontend — Vũ), `T-024` (Auth Tests)
**Sources**: `docs/requirements/functional-requirements.md` (`FR-AUTH-01..03`), `docs/requirements/business-rules.md` (`BR-AUTH-01..07`), `docs/requirements/non-functional-requirements.md` (`NFR-SEC-01`), `docs/requirements/use-case-specification.md` (`UC-01`)

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-AUTH-01) - Register & Auto-Login by Role (Priority: P1)

Là một Guest (Teacher hoặc Student), tôi muốn đăng ký tài khoản bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò để tự động đăng nhập và được đưa tới trang chủ đúng vai trò của mình.

**Why this priority**: Không có tài khoản và vai trò thì không thể sử dụng bất kỳ tính năng nào khác trong Sprint 1 (`CLS`, `EXM`, `ASG`).

**Independent Test**: Mở `/register`, nhập họ tên, email mới, mật khẩu `>= 8` ký tự, chọn `Teacher` hoặc `Student` → nhận HTTP `201`, cookie phiên được thiết lập, chuyển hướng đúng sang `/teacher` hoặc `/student`.

**Acceptance Scenarios**:

1. **[AC1-US-AUTH-01]** **Given** Guest đang ở trang `/register`, **When** nhập đầy đủ họ tên, email chưa tồn tại, mật khẩu `>= 8` ký tự, chọn `Teacher`, bấm Tạo tài khoản, **Then** hệ thống tạo `users` + `org_members(role='teacher')` + `auth_sessions`, set cookie `HttpOnly` 24h và chuyển hướng sang `/teacher`.
2. **[AC2-US-AUTH-01]** **Given** Guest đang ở trang `/register`, **When** nhập email đã tồn tại (không phân biệt hoa/thường) mật khẩu `< 8` ký tự, hoặc bỏ trống ô bắt buộc, **Then** server từ chối (`409` cho email trùng, `422` cho validation), giao diện báo lỗi ngay tại ô tương ứng và giữ lại họ tên, email, vai trò (chỉ xóa/giữ an toàn ô mật khẩu).

**History (US1):**
- v1 (2026-11-29, Team): Khởi tạo.
- v2 (2026-12-31, PO Vũ): `CR-12` / `D-19` — `AC-001-01` đổi tên nút "Đăng ký" thành "Tạo tài khoản"; hành vi giữ nguyên.
- v3 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.
- v4 (2027-01-01, Quang): `CR-14` / `D-21` — `AC2-US-AUTH-01` thêm trường hợp bỏ trống ô bắt buộc.

---

### User Story 2 (US-AUTH-02) - Login, Session Persistence (24h) & Logout (Priority: P1)

Là một Teacher hoặc Student đã có tài khoản, tôi muốn đăng nhập để duy trì phiên trong 24 giờ (không bị mất phiên khi tải lại trang) và đăng xuất khi dùng xong để bảo vệ tài khoản.

**Why this priority**: Bắt buộc để người dùng làm việc liên tục và bảo vệ phiên trên máy dùng chung.

**Independent Test**: Đăng nhập với tài khoản hợp lệ → F5 tải lại trang vẫn giữ phiên; bấm Đăng xuất → phiên bị thu hồi ở DB, truy cập lại trang nội bộ bị đẩy về `/login`.

**Acceptance Scenarios**:

1. **[AC1-US-AUTH-02]** **Given** người dùng nhập đúng email và mật khẩu trên `/login`, **When** gửi form, **Then** server tạo bản ghi `auth_sessions` với `expires_at = created_at + 24h`, set cookie `HttpOnly` và điều hướng về `/teacher` hoặc `/student` theo `org_members.role`.
2. **[AC2-US-AUTH-02]** **Given** người dùng nhập sai email hoặc sai mật khẩu, **When** gửi form, **Then** server trả `401` với thông báo lỗi chung (không tiết lộ sai email hay sai mật khẩu để tránh dò tài khoản, `BR-AUTH-06`).
3. **[AC1-US-AUTH-02]** **Given** người dùng đã đăng nhập, **When** bấm Đăng xuất (`POST /api/v1/auth/logout`), **Then** server đánh dấu `revoked_at = now()`, xóa cookie phiên, frontend xóa trạng thái phiên và điều hướng về `/login`; các trang bảo vệ không còn truy cập được (`TC-002`).

**History (US2):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-AUTH-02, US-AUTH-03) - Server-Side Role & Ownership Enforcement (Priority: P1)

Là hệ thống, mọi API nghiệp vụ phải kiểm tra xác thực, vai trò và quyền sở hữu dữ liệu ở phía backend (không chỉ ẩn nút trên giao diện) để ngăn truy cập trái phép.

**Why this priority**: Yêu cầu bảo mật cốt lõi (`FR-AUTH-03`, DoD Sprint 1).

**Independent Test**: Dùng session của `Student` gọi thẳng API của `Teacher` hoặc API xem lớp chưa tham gia → server trả `403` / `404` và không trả dữ liệu (`TC-003`).

**Acceptance Scenarios**:

1. **[AC3-US-AUTH-02]** **Given** Request không có session hoặc session đã hết hạn/revoked, **When** gọi API yêu cầu đăng nhập, **Then** server trả `401 Unauthorized`.
2. **[AC1-US-AUTH-03]** **Given** tài khoản `Student`, **When** gọi API dành riêng cho `Teacher` (ví dụ `POST /api/v1/classes`), **Then** server trả `403 Forbidden`.
3. **[AC1-US-AUTH-03]** **Given** tài khoản `Student` thuộc lớp A, **When** gọi API truy cập tài nguyên của lớp B mà mình không ghi danh, **Then** server trả `404` và không trả bất kỳ dữ liệu nào của lớp B.
4. **[AC2-US-AUTH-03]** **Given** Teacher A không sở hữu lớp B, **When** Teacher A gọi API sửa, lưu trữ, tạo lại mã hoặc xem danh sách nộp của lớp B, **Then** server trả `404` và không trả dữ liệu của lớp B.

**History (US3):**
- v1 (2026-11-29, Team (Spec Kit)): Khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề; thêm kịch bản `AC2-US-AUTH-03` (đã có trong `user-stories.md` nhưng spec chưa ghi).
- v3 (2027-01-01, Quang): `CR-14` / `D-21` — `AC1-US-AUTH-03` ghi rõ lớp không ghi danh trả `404` như hệ thống đang làm.

---

### Edge Cases

- Email đăng ký có chữ hoa (`User@Example.com` vs `user@example.com`): chuẩn hóa `lower(email)` khi kiểm tra trùng và đăng nhập (`database-design.md` §4).
- Request đăng nhập/đăng ký tuyệt đối không log `password` hoặc `passwordHash` (`BR-AUTH-04`).
- Mutation API (`POST`/`PATCH`/`DELETE`) kiểm tra `Origin` khớp với `CORS_ORIGIN` cho phép (`overall-design.md` §3.1).
- Phiên hết hạn giữa lúc thi (chuẩn bị cho Sprint 2): `BR-AUTH-05` yêu cầu kiểm tra phiên còn đủ thời lượng + 30s trước khi cho bắt đầu Attempt.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-AUTH-01**: Người dùng đăng ký bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò `Teacher` hoặc `Student`. Email là duy nhất trên toàn hệ thống.
- **FR-AUTH-02**: Người dùng đăng nhập bằng email + mật khẩu; đăng xuất thì phiên đăng nhập kết thúc và các trang cần đăng nhập không truy cập được nữa.
- **FR-AUTH-03**: Hệ thống kiểm tra vai trò và quyền sở hữu với mọi yêu cầu truy cập dữ liệu ở phía server, không chỉ ẩn chức năng trên giao diện.
- **NFR-SEC-01**: Mật khẩu chỉ lưu dạng băm một chiều có salt (Argon2id/bcrypt); phiên đăng nhập hết hạn sau 24 giờ kể từ lúc đăng nhập.

### Key Entities

- **Organization (`organizations`)**: Tenant mặc định cho MVP (`timezone = Asia/Ho_Chi_Minh`).
- **User (`users`)**: `id`, `email` (unique case-insensitive), `password_hash`, `full_name`, `last_login_at`.
- **OrgMember (`org_members`)**: Liên kết `(org_id, user_id)` với `role` (`teacher` | `student` | `admin`) và `status`.
- **AuthSession (`auth_sessions`)**: `id`, `user_id`, `token_hash` (SHA-256 của opaque session token), `expires_at` (`+24h`), `revoked_at`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `TC-001`, `TC-002`, `TC-003` trong `docs/planning/testing-and-quality.md` đều `Pass`.
- **SC-002**: Kiểm tra DB `users` không có mật khẩu dạng rõ; log server không chứa `password`; `expires_at - created_at = 24 giờ`.
- **SC-003**: Toàn bộ form đăng ký/đăng nhập hiển thị lỗi đúng ô trên Chrome/Edge/Firefox ở độ phân giải tối thiểu `1280×720`.
- **SC-004**: Độ phủ test phần nghiệp vụ `auth` đạt `>= 60%`.

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-29 | Team (Spec Kit) | Khởi tạo và phê duyệt đặc tả `001-auth` cho Sprint 1 (`FR-AUTH-01..03`, `UC-01`). |
| 1.1 | 2026-12-28 | Vũ | Bổ sung mã truy vết `AC-001-01..08` cho 8 kịch bản nghiệm thu và thêm mục History. |
| 1.2 | 2026-12-31 | Vũ | Áp dụng `CR-12` / `D-19`: `AC-001-01` đổi tên nút thành "Tạo tài khoản"; trang giới thiệu và cách mở form đặc tả ở `specs/015-landing-login`. |
| 1.3 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-001-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.4 | 2027-01-01 | Quang | Áp dụng `CR-14` / `D-21`: `AC2-US-AUTH-01` thêm trường hợp bỏ trống ô bắt buộc; `AC1-US-AUTH-03` ghi rõ lớp không ghi danh trả `404`. Hành vi không đổi. |
