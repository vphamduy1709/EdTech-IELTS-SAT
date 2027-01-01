# Feature Specification: Trang giới thiệu và đăng nhập (F01)

**Feature Branch**: `feat/landing-login`

**Created**: 2026-12-31

**Status**: Implemented (`CR-12` / `D-19`, `T-082`, 2026-12-31)

**Sprint Tasks**: `T-082` (Vũ) — SHOULD

**Sources**: `docs/requirements/functional-requirements.md` (`FR-AUTH-04`; giữ nguyên `FR-AUTH-01`, `FR-AUTH-02`), `docs/requirements/use-case-specification.md` (`UC-01`, luồng `A1a`–`A1c`), `docs/requirements/user-stories.md` (`US-AUTH-04`), `docs/design/README.md` (mục CR-12), `docs/planning/change-decision-log.md` (`CR-12`, `D-19`, `D-17`)

**Input**: User description: "Trang giới thiệu công khai tại / cho người chưa đăng nhập; đăng ký và đăng nhập mở dạng hộp thoại trên trang đó (/login, /register). Theo FR-AUTH-04, US-AUTH-04 (AC1–AC5), UC-01, task T-082. Tính năng chưa có ghi "Sắp có". Không đổi API, database, backend. Ngoài phạm vi: dashboard theo dõi học sinh, bảng giá, đăng nhập Google."

## Phạm vi

Người chưa có tài khoản mở địa chỉ gốc của sản phẩm và thấy sản phẩm làm được gì, rồi đăng ký hoặc đăng nhập mà không rời trang. Trang này thay trang chủ công khai và hai màn Đăng nhập, Đăng ký của T-013.

**Ngoài phạm vi**: các màn theo dõi học sinh có trong ảnh minh họa, gửi lời nhắc từ giáo viên, bảng giá, đăng nhập bằng Google, quên mật khẩu, và mọi thay đổi ở API, database hoặc cách xác thực.

## User Scenarios & Testing *(mandatory)*

### User Story 1 (US-AUTH-04) - Xem trang giới thiệu rồi đăng ký hoặc đăng nhập (Priority: P1)

Là một Guest, tôi muốn xem sản phẩm làm được gì và mở form đăng ký hoặc đăng nhập ngay trên trang đó, để biết sản phẩm có hợp với mình không trước khi tạo tài khoản.

**Why this priority**: Đây là lối vào duy nhất của sản phẩm. Nếu form không mở được thì không ai dùng được phần còn lại.

**Independent Test**: Mở `/` khi chưa đăng nhập, bấm Đăng nhập, đóng form, bấm "Tạo tài khoản giáo viên", đăng ký một tài khoản mới và vào được trang chủ của giáo viên.

**Acceptance Scenarios**:

1. **[AC1-US-AUTH-04]** **Given** Guest đang ở `/`, **When** bấm Đăng nhập hoặc Tạo tài khoản, **Then** form tương ứng mở ngay trên trang, trang phía sau vẫn còn, và con trỏ nằm ở ô đầu tiên của form.
2. **[AC2-US-AUTH-04]** **Given** form đang mở, **When** Guest bấm nút đóng hoặc phím Esc, **Then** form đóng và Guest ở `/`.
3. **[AC3-US-AUTH-04]** **Given** Guest đang ở `/`, **When** bấm "Tạo tài khoản giáo viên", **Then** form đăng ký mở với vai trò Teacher được chọn sẵn, và Guest vẫn đổi được vai trò.
4. **[AC6-US-AUTH-04]** **Given** Guest mở thẳng `/login` hoặc `/register`, **When** trang tải xong, **Then** form tương ứng hiện sẵn trên trang giới thiệu.
5. **[AC7-US-AUTH-04]** **Given** người dùng đã đăng nhập, **When** mở `/`, **Then** được chuyển tới trang chủ theo vai trò của mình.

**History (US1):**
- v1 (2026-12-31, Vũ): `CR-12` / `D-19` — khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 2 (US-AUTH-04) - Đăng nhập lại giữa giờ thi vẫn quay về đúng bài (Priority: P1)

Là một Student hết phiên khi đang thi, tôi muốn đăng nhập lại và quay về đúng bài đang làm, để không mất thời gian tìm lại bài.

**Why this priority**: Luồng này đã có từ `T-028`. Thay màn đăng nhập mà làm hỏng nó thì học sinh mất giờ thi.

**Independent Test**: Mở đường dẫn đăng nhập lại do phòng thi tạo ra, chuyển sang form Tạo tài khoản rồi quay lại, đóng và mở lại form, đăng nhập và kiểm tra trang đến là bài đang thi.

**Acceptance Scenarios**:

1. **[AC4-US-AUTH-04]** **Given** Student được phòng thi đưa về form đăng nhập, **When** chuyển sang form Tạo tài khoản rồi quay lại, hoặc đóng form rồi mở lại, **Then** đường về bài thi vẫn được giữ.
2. **[AC4-US-AUTH-04]** **Given** đường về bài thi đang được giữ, **When** Student đăng nhập đúng, **Then** vào thẳng bài đang thi, không về trang chủ.

**History (US2):**
- v1 (2026-12-31, Vũ): `CR-12` / `D-19` — khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 3 (US-AUTH-04) - Trang chỉ hứa những gì sản phẩm làm được (Priority: P2)

Là một Guest, tôi muốn phân biệt được tính năng đang có với tính năng sắp có, để không đăng ký vì một thứ chưa dùng được.

**Why this priority**: Không chặn việc đăng ký, nhưng phải xong trước khi đưa trang cho khách xem.

**Independent Test**: Đối chiếu từng ảnh và từng câu mô tả tính năng trên trang với danh sách tính năng đang chạy trong app.

**Acceptance Scenarios**:

1. **[AC5-US-AUTH-04]** **Given** một ảnh hoặc phần mô tả nói về tính năng chưa có trong app (màn Tổng quan của giáo viên, theo dõi từng học sinh, lời nhắc gửi tới học sinh), **When** Guest xem phần đó, **Then** thấy nhãn "Sắp có" ở chính phần đó, kể cả ảnh đầu trang.
2. **[AC8-US-AUTH-04]** **Given** gợi ý AI đang tắt, **When** Guest đọc toàn bộ trang, **Then** không có nội dung nào nói tới gợi ý AI.
3. **[AC9-US-AUTH-04]** **Given** người dùng xem trang giới thiệu rồi vào app, **When** đọc tên sản phẩm, **Then** ở cả hai nơi đều là "IELTS Prep".

**History (US3):**
- v1 (2026-12-31, Vũ): `CR-12` / `D-19` — khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### User Story 4 (US-AUTH-04) - Xem trang trên điện thoại (Priority: P3)

Là một Guest mở trang từ link gửi qua điện thoại, tôi muốn đọc trang và mở được form, để không phải đợi tới lúc ngồi vào máy tính.

**Why this priority**: Link thường được gửi qua tin nhắn. Phòng thi vẫn chỉ hỗ trợ máy tính (`NFR-USA-01`).

**Independent Test**: Mở `/` ở bề ngang 375 px, cuộn hết trang, mở form đăng nhập.

**Acceptance Scenarios**:

1. **[AC10-US-AUTH-04]** **Given** màn hình rộng 375 px, **When** Guest cuộn hết trang và mở form đăng nhập, **Then** không phải cuộn ngang, và mọi ô, nút của form đều bấm được.

**History (US4):**
- v1 (2026-12-31, Vũ): `CR-12` / `D-19` — khởi tạo.
- v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-<US>` theo `user-stories.md` và ghi mã US ở tiêu đề.

---

### Edge Cases

- Người đã đăng nhập mở thẳng `/login`: giữ cách xử lý hiện có, gồm cả trường hợp phòng thi yêu cầu đăng nhập lại.
- Sai mật khẩu, email trùng, mật khẩu ngắn: giữ nguyên thông báo và vị trí báo lỗi theo `specs/001-auth` (`AC2-US-AUTH-01`, `AC2-US-AUTH-02`).
- Người dùng bật chế độ giảm chuyển động: nội dung hiện đủ mà không cần hiệu ứng cuộn.
- Chỉ dùng bàn phím: mở form, chuyển ô, đóng form và đổi tab tính năng đều làm được.
- Bấm nút Back của trình duyệt khi form đang mở: quay về trang giới thiệu, không rời sản phẩm.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-AUTH-04** (SHOULD): Người chưa đăng nhập xem được trang giới thiệu sản phẩm và mở form đăng ký, đăng nhập ngay trên trang đó. Tính năng chưa có trong app phải ghi nhãn "Sắp có". Cụ thể:
  - Trang giới thiệu, form đăng nhập và form đăng ký mỗi thứ có một địa chỉ riêng, gửi link được.
  - Trang không hiển thị dữ liệu thật của lớp hoặc học sinh; số liệu minh họa được ghi rõ là ví dụ.
  - Trang không có lời chứng thực hoặc số liệu chưa kiểm chứng.
  - Phần bấm thử trên trang chạy bằng dữ liệu mẫu, không cần đăng nhập và không gửi dữ liệu đi.
- **FR-AUTH-01**, **FR-AUTH-02** (MUST): giữ nguyên hành vi. Chỉ đổi cách trình bày form và tên nút "Đăng ký" thành "Tạo tài khoản".

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Từ trang giới thiệu, Guest mở được form đăng nhập hoặc đăng ký bằng một lần bấm.
- **SC-002**: 100% phần nói về tính năng chưa có trong app mang nhãn "Sắp có".
- **SC-003**: Mọi kịch bản nghiệm thu của `specs/001-auth` vẫn đạt.
- **SC-004**: Trang không cuộn ngang ở bề ngang 375, 768 và 1280 px.
- **SC-005**: `TC-067`, `TC-068`, `TC-069` đều Pass trước khi merge code.

## Assumptions

- Khách chính của trang là giáo viên; học sinh thường vào bằng link hoặc mã lớp do giáo viên gửi.
- Bản mẫu [`design-2/landing/index.html`](../../docs/design/design-2/landing/index.html) đã được PO chốt; ba điểm phải làm khác bản mẫu ghi ở [`docs/design/README.md`](../../docs/design/README.md).
- Trang ghi rõ sản phẩm độc lập với các đơn vị sở hữu kỳ thi IELTS. Việc rà soát nhãn hiệu trước khi bán ra nằm ngoài đặc tả này.
- Code merge trước cuối ngày 05/01/2027 hoặc từ 08/01/2027 (`D-17`); PO chọn thời điểm.

## Truy vết kiểm thử

| Test case | Acceptance criteria |
| --- | --- |
| `TC-067` | `AC1-US-AUTH-04` |
| `TC-068` | `AC4-US-AUTH-04` |
| `TC-069` | `AC5-US-AUTH-04` |
| `TC-083` | `AC2-US-AUTH-04` |
| `TC-084` | `AC3-US-AUTH-04` |
| `TC-085` | `AC6-US-AUTH-04` |
| `TC-086` | `AC7-US-AUTH-04` |
| `TC-087` | `AC8-US-AUTH-04` |
| `TC-088` | `AC9-US-AUTH-04` |
| `TC-089` | `AC10-US-AUTH-04` |

## History

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-12-31 | Vũ (Spec Kit) | Khởi tạo đặc tả trang giới thiệu và đăng nhập theo `CR-12` / `D-19`, task `T-082` (`AC-015-01..11`). |
| 1.1 | 2026-12-31 | Vũ | Hoàn tất code và test của `T-082`; chuyển trạng thái đặc tả từ `Draft` sang `Implemented`. Tiêu chí nghiệm thu không đổi. |
| 1.2 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: dùng mã AC của `user-stories.md` (`AC<n>-<US>`) thay mã riêng `AC-015-xx`; ghi mã US ở tiêu đề User Story. Bảng mã cũ – mới: `docs/planning/ac-code-mapping.md`. Hành vi không đổi. |
| 1.3 | 2027-01-01 | Quang | Áp dụng `CR-13` / `D-20`: mục Truy vết kiểm thử ghi mỗi TC một AC; `TC-067..069` thu hẹp, phần còn lại chuyển sang `TC-083..089`. Tiêu chí nghiệm thu không đổi. |
