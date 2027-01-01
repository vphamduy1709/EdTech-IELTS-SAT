# **User Story Specification – Nền tảng luyện thi IELTS (MVP)**

---

## **1. Giới thiệu, Vai trò Người dùng & Quy ước**

Tài liệu này chuyển hóa toàn bộ yêu cầu từ phân tích các bên liên quan (Stakeholder Analysis), quy tắc nghiệp vụ (Business Rules), đặc tả phần mềm (SRS bản 19/11/2026) và 8+1 Use Case thành danh sách User Story chuẩn Agile cho giai đoạn MVP của nền tảng luyện thi IELTS (kỹ năng Reading và Writing Task 2), cùng phần mở rộng Listening, Speaking và Writing Task 1 của Sprint 3 (mới) theo CR-10. Mỗi User Story gắn chặt với giá trị giải quyết điểm đau thực tế của giáo viên và học sinh khi thay thế quy trình rời rạc qua Zalo, Google Forms, Google Docs và Google Meet.

Tài liệu có 56 User Story (45 MUST + 11 SHOULD), bao phủ 66 yêu cầu chức năng (53 MUST + 13 SHOULD) và các hành vi ràng buộc từ 26 yêu cầu phi chức năng (19 MUST + 7 SHOULD). Trong đó baseline MVP có 39 story, 43 FR và 18 NFR; Sprint 3 (mới) thêm 17 story, 23 FR và 8 NFR theo CR-10 và CR-12. Các câu chuyện được chia thành 8 Epic tương ứng với 8 module của SRS (AUTH, CLS, EXM, ASG, TAKE, GRD, DSH, NTF), đi kèm tiêu chí nghiệm thu Given–When–Then làm cơ sở viết Issue trên GitHub, lập kế hoạch Sprint và xây dựng test tự động.

### **1.1 Vai trò người dùng (Personas)**

Dựa trên Stakeholder Analysis (SH-01, SH-02) và SRS mục 2.2, hệ thống phục vụ 3 vai trò người dùng chính và 1 tác nhân hệ thống ngoài:

| **Vai trò** | **Định danh từ Stakeholder / SRS** | **Mục tiêu & Điểm đau cần giải quyết** |
| --- | --- | --- |
| Guest | Người dùng chưa đăng nhập (SRS 2.2) | Cần đăng ký đúng vai trò Teacher/Student hoặc đăng nhập nhanh, an toàn với phiên 24 giờ. |
| Teacher | Giáo viên IELTS độc lập hoặc tại trung tâm nhỏ (SH-01) | Gom quản lý lớp, soạn đề không thiếu đáp án, giao bài có deadline và chấm Writing 4 tiêu chí về một nơi. Từ Sprint 3 (mới): soạn và giao đề cả 4 kỹ năng, nghe bản ghi và chấm Speaking theo 4 tiêu chí. |
| Student | Học sinh luyện thi IELTS (SH-02) | Thi thử trên giao diện giống IELTS on Computer (≥ 1280×720), không mất bài khi mất mạng/reload, xem điểm và đáp án đúng lúc. Từ Sprint 3 (mới): nghe audio đúng một lần, thu âm bài nói và không mất bản ghi khi mất mạng. |
| Dịch vụ AI (Ngoài) | LLM API gợi ý chấm Writing (SH-10, SHOULD) | Hỗ trợ gợi ý band & lỗi ngữ pháp/từ vựng bất đồng bộ; không bao giờ chặn luồng chấm tay hay tự công bố điểm. |

### **1.2 Quy ước đánh mã, MoSCoW và Tổng quan 8 Epic**

- **Cấu trúc mã:** US-<MODULE>-<STT> (ví dụ US-TAKE-05). Mỗi story viết theo mẫu: "Là một \[Vai trò\], tôi muốn \[Hành động\], để \[Giá trị\]".
- **Mã tiêu chí nghiệm thu (AC):** `AC<n>-US-<MODULE>-<STT>`, ví dụ `AC2-US-CLS-01` là tiêu chí số 2 của US-CLS-01. File này là nơi duy nhất cấp mã AC; `specs/*/spec.md` và tên test dùng lại đúng mã đó. Mỗi AC thuộc đúng một US. Bỏ một AC thì bỏ luôn số của nó, không dùng lại cho AC khác.
- **Một AC có thể có nhiều TC, một TC thuộc tối đa một AC** (`CR-14`). Luồng lỗi có quy tắc nghiệp vụ hoặc kết quả người dùng thấy khác thì là AC riêng.
- **Mọi AC đều có mã đầy đủ** (`CR-15`), kể cả story chưa làm; TC của các story đó ghi trong [`testing-and-quality.md`](../planning/testing-and-quality.md) và chưa có test. Bảng mã cũ – mới nằm ở [`ac-code-mapping.md`](../planning/ac-code-mapping.md).
- **Phân loại MoSCoW:** MUST (story của MVP bắt buộc xong trước mốc chốt tính năng 18/12/2026; story của Sprint 3 (mới) theo mốc riêng trong `sprint-plan.md`); SHOULD (chỉ kéo vào Sprint 2 hoặc sau khi MUST của module liên quan đạt DoD và Sprint 1 đạt ≥ 100% kế hoạch; ưu tiên P1-1 Gợi ý AI và P1-2 Dashboard lớp).
- **Quy tắc đề xuất \[Đề xuất\]:** Các điểm gắn nhãn \[Đề xuất\] được kế thừa từ Use Case Specification & Business Rules mục 10.2, cần nhóm xác nhận trước khi khóa bộ test tự động.

| **Epic / Module** | **Use Case** | **Số US MUST** | **Số US SHOULD** | **FR bao phủ** | **Sprint chính** |
| --- | --- | --- | --- | --- | --- |
| F01 · AUTH – Xác thực & Phân quyền | UC-01 | 3 | 1 | FR-AUTH-01..04 (3 MUST, 1 SHOULD) | Sprint 1 / Sprint 3 (mới) |
| F02 · CLS – Lớp học & Buổi học | UC-02, UC-03 | 6 | 1 | FR-CLS-01..07 (6 MUST, 1 SHOULD) | Sprint 1 / Backlog |
| F03 · EXM – Soạn đề 4 kỹ năng | UC-04 | 8 | 2 | FR-EXM-01..14 (10 MUST, 4 SHOULD) | Sprint 1 / Sprint 3 (mới) |
| F04 · ASG – Giao bài & Nộp bài | UC-05 | 5 | 0 | FR-ASG-01..05 (5 MUST) | Sprint 1 / Sprint 3 (mới) |
| F05 · TAKE – Phòng thi IELTS on Computer | UC-06 | 13 | 0 | FR-TAKE-01..16 (16 MUST) | Sprint 2 / Sprint 3 (mới) |
| F06 · GRD – Chấm bài & Kết quả | UC-07, UC-08 | 9 | 2 | FR-GRD-01..14 (12 MUST, 2 SHOULD) | Sprint 2 / Sprint 3 (mới) |
| F07 · DSH – Trang chủ & Thống kê | UC-09 (đề xuất) | 1 | 3 | FR-DSH-01..04 (1 MUST, 3 SHOULD) | Sprint 2 / Backlog |
| F08 · NTF – Thông báo trong ứng dụng | Mở rộng UC-05, 07 | 0 | 2 | FR-NTF-01..02 (2 SHOULD) | Backlog (P1-4) |
| Tổng cộng (8 Epic) | UC-01..09 | 45 | 11 | 53 MUST + 13 SHOULD = 66 FR | S1: 18 FR; S2: 17 FR; Sprint 3 (mới): 18 FR MUST |

## **2. Epic F01: Xác thực & Phân quyền (AUTH)**

Epic AUTH thiết lập cổng vào an toàn cho Guest trở thành Teacher hoặc Student, đồng thời bảo vệ dữ liệu từng lớp học và đề thi ở tầng backend. Khác với việc chỉ ẩn nút trên giao diện, mọi API đều phải kiểm tra vai trò và quyền sở hữu trước khi trả dữ liệu (FR-AUTH-03), kèm chính sách lưu mật khẩu băm có salt và phiên đăng nhập hết hạn sau 24 giờ.

**US-AUTH-01 – Đăng ký tài khoản theo vai trò  \[MUST\]**  •  Sprint: Sprint 1  •  UC-01  •  FR-AUTH-01

**Là một Guest**, tôi muốn đăng ký tài khoản bằng họ tên, email duy nhất, mật khẩu tối thiểu 8 ký tự và chọn vai trò Teacher hoặc Student, để *tôi có tài khoản đúng vai trò để bắt đầu tạo lớp hoặc tham gia học ngay*.

**Ràng buộc & Truy vết:** BR: BR-AUTH-01..04 | NFR: NFR-SEC-01 | Mật khẩu chỉ lưu dạng băm một chiều có salt, không ghi log plaintext

- **AC1-US-AUTH-01 (Đăng ký hợp lệ): Given** Guest ở trang Đăng ký với email chua@example.com chưa tồn tại; **When** Guest nhập đủ họ tên, email, mật khẩu ≥ 8 ký tự, chọn vai trò Teacher hoặc Student và bấm Tạo tài khoản; **Then** hệ thống tạo tài khoản (lưu mật khẩu dạng băm có salt), tự động đăng nhập tạo phiên 24 giờ và chuyển tới trang chủ tương ứng vai trò.
- **AC2-US-AUTH-01 (Thông tin đăng ký không hợp lệ): Given** đã có tài khoản email lan@example.com; **When** Guest đăng ký bằng email lan@example.com, mật khẩu 7 ký tự hoặc bỏ trống ô bắt buộc; **Then** hệ thống từ chối tạo tài khoản, báo lỗi tại ô tương ứng và giữ nguyên các giá trị đã nhập trừ mật khẩu.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, PO Vũ): `CR-12` / `D-19` — AC1 đổi tên nút "Đăng ký" thành "Tạo tài khoản". · v3 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-AUTH-01`. · v4 (2027-01-01, Quang): `CR-14` / `D-21` — AC2 thêm trường hợp bỏ trống ô bắt buộc (đã có trong app).

**US-AUTH-02 – Đăng nhập, đăng xuất và hết hạn phiên 24 giờ  \[MUST\]**  •  Sprint: Sprint 1  •  UC-01  •  FR-AUTH-02

**Là một Teacher / Student**, tôi muốn đăng nhập bằng email/mật khẩu và đăng xuất khi rời máy, đồng thời hệ thống tự kết thúc phiên sau 24 giờ, để *bảo vệ tài khoản cá nhân và ngăn truy cập trái phép trên thiết bị dùng chung*.

**Ràng buộc & Truy vết:** BR: BR-AUTH-05..06 | NFR: NFR-SEC-01 | \[Đề xuất\] Sai thông tin hiển thị thông báo chung; hết hạn khi đang thi vẫn giữ bản lưu cục bộ

- **AC1-US-AUTH-02 (Đăng nhập và đăng xuất): Given** người dùng đã có tài khoản hợp lệ; **When** người dùng đăng nhập đúng email/mật khẩu rồi sau đó bấm Đăng xuất; **Then** sau đăng nhập phiên hợp lệ tối đa 24 giờ; sau đăng xuất phiên kết thúc ngay và mọi trang cần đăng nhập đều bị chặn.
- **AC2-US-AUTH-02 (Sai thông tin đăng nhập): Given** người dùng ở trang Đăng nhập; **When** nhập sai email hoặc sai mật khẩu; **Then** hệ thống từ chối tạo phiên và hiển thị thông báo lỗi chung (không nêu rõ sai email hay mật khẩu).
- **AC3-US-AUTH-02 (Phiên hết hạn sau 24 giờ): Given** phiên đăng nhập đã quá 24 giờ; **When** người dùng thực hiện thao tác tiếp theo; **Then** yêu cầu bị từ chối và điều hướng về trang Đăng nhập (nếu đang làm bài thi thì bản lưu cục bộ vẫn được giữ để khôi phục sau khi đăng nhập lại).
- **AC4-US-AUTH-02 (Đăng xuất khi còn bài chưa đồng bộ): Given** Student đăng xuất khi máy còn câu trả lời chưa lên được server; **When** bấm Đăng xuất; **Then** hệ thống thử đồng bộ trước; nếu vẫn còn thì hỏi xác nhận, rồi mới xóa bản nháp của Student trên máy.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-AUTH-02`; thêm AC4 chuyển từ `specs/`.

**US-AUTH-03 – Kiểm tra vai trò và quyền sở hữu tại server  \[MUST\]**  •  Sprint: Sprint 1  •  UC-01  •  FR-AUTH-03

**Là một Teacher / Student**, tôi muốn hệ thống kiểm tra chặt vai trò và quyền sở hữu dữ liệu trên mọi yêu cầu gửi tới server, để *không ai có thể xem trộm danh sách học sinh, bài làm hoặc thao tác trên lớp/đề của người khác*.

**Ràng buộc & Truy vết:** BR: BR-AUTH-07 | NFR: NFR-SEC-02 | Không chỉ ẩn nút trên giao diện; áp dụng cho toàn bộ endpoint

- **AC1-US-AUTH-03 (Student gọi API trái phép): Given** Student A không thuộc lớp IELTS-7.0; **When** Student A gọi trực tiếp API lấy danh sách học sinh hoặc bài tập của lớp IELTS-7.0, hoặc gọi API tạo lớp của Teacher; **Then** server không trả dữ liệu: lớp chưa tham gia trả lỗi không tìm thấy (404), API dành cho Teacher trả lỗi không có quyền (403).
- **AC2-US-AUTH-03 (Teacher truy cập lớp của Teacher khác): Given** Teacher A sở hữu lớp A, Teacher B sở hữu lớp B; **When** Teacher A gửi yêu cầu sửa hoặc xem bài nộp của lớp B; **Then** server từ chối truy cập vì không phải chủ sở hữu lớp B.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-AUTH-03`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — AC1 sửa theo hệ thống: dữ liệu của lớp chưa tham gia trả 404, chỉ API dành cho Teacher trả 403.

**US-AUTH-04 – Xem trang giới thiệu rồi đăng ký hoặc đăng nhập  \[SHOULD\]**  •  Sprint: Sprint 3 (mới)  •  UC-01  •  FR-AUTH-04

**Là một Guest**, tôi muốn xem sản phẩm làm được gì trước khi tạo tài khoản, để *biết nó có hợp với việc dạy hoặc học IELTS của mình không*.

**Ràng buộc & Truy vết:** `CR-12`, `D-19` | Trang giới thiệu không hiển thị dữ liệu thật, lời chứng thực hoặc số liệu chưa kiểm chứng

- **AC1-US-AUTH-04 (Mở form): Given** Guest ở trang giới thiệu; **When** bấm Đăng nhập hoặc Tạo tài khoản; **Then** form tương ứng mở ngay trên trang và con trỏ nằm ở ô đầu tiên của form.
- **AC2-US-AUTH-04 (Đóng form): Given** form đang mở; **When** Guest bấm nút đóng hoặc phím Esc; **Then** form đóng và Guest vẫn ở trang giới thiệu.
- **AC3-US-AUTH-04 (Chọn sẵn vai trò): Given** Guest bấm "Tạo tài khoản giáo viên"; **When** form đăng ký mở; **Then** vai trò Teacher được chọn sẵn.
- **AC4-US-AUTH-04 (Giữ đường về phòng thi): Given** Student hết phiên khi đang thi và được đưa về form đăng nhập; **When** chuyển qua lại giữa hai form hoặc đóng rồi mở lại; **Then** sau khi đăng nhập vẫn quay về đúng bài thi.
- **AC5-US-AUTH-04 (Tính năng chưa có): Given** trang nói tới hoặc có ảnh của một tính năng chưa có trong app; **When** Guest xem phần đó; **Then** thấy nhãn "Sắp có" ở chính phần đó.
- **AC6-US-AUTH-04 (Mở thẳng địa chỉ form): Given** Guest mở thẳng địa chỉ Đăng nhập hoặc Tạo tài khoản; **When** trang tải xong; **Then** form tương ứng hiện sẵn trên trang giới thiệu.
- **AC7-US-AUTH-04 (Đã đăng nhập): Given** người dùng đã đăng nhập; **When** mở trang giới thiệu; **Then** được chuyển tới trang chủ theo vai trò.
- **AC8-US-AUTH-04 (Không nhắc gợi ý AI khi đang tắt): Given** gợi ý AI đang tắt; **When** Guest đọc toàn bộ trang; **Then** không có nội dung nào nói tới gợi ý AI.
- **AC9-US-AUTH-04 (Một tên sản phẩm): Given** người dùng xem trang giới thiệu rồi vào app; **When** đọc tên sản phẩm; **Then** cả hai nơi đều là "IELTS Prep".
- **AC10-US-AUTH-04 (Xem trên điện thoại): Given** màn hình rộng 375 px; **When** Guest cuộn hết trang và mở form đăng nhập; **Then** không phải cuộn ngang, mọi ô và nút của form đều bấm được.
- **History:** v1 (2026-12-31, PO Vũ): `CR-12` / `D-19` — khởi tạo. · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-AUTH-04`; thêm AC6–AC10 chuyển từ `specs/`.

## **3. Epic F02: Quản lý Lớp học & Buổi học (CLS)**

Epic CLS thay thế nhóm chat Zalo và lịch gửi tay rời rạc: giáo viên tạo lớp, phát hành mã tham gia 6 ký tự (có thể làm mới), lên lịch buổi học kèm link Google Meet/Zoom dán tay; học sinh nhập mã để ghi danh nhiều lớp và xem lịch học tập trung. Tính năng nhận xét sau buổi học (FR-CLS-07) nằm ở nhóm SHOULD để mở rộng khi còn dư năng lực.

**US-CLS-01 – Tạo, sửa và lưu trữ (Archive) lớp học  \[MUST\]**  •  Sprint: Sprint 1  •  UC-02  •  FR-CLS-01

**Là một Teacher**, tôi muốn tạo lớp học (tên, mô tả, band mục tiêu), chỉnh sửa thông tin và lưu trữ lớp khi kết thúc khóa, để *tổ chức các lớp IELTS gọn gàng mà vẫn bảo toàn dữ liệu bài làm cũ*.

**Ràng buộc & Truy vết:** BR: BR-CLS-01..02 | Đã chốt ngày 28/11/2026 (FRD §10.2 #1): lớp lưu trữ ẩn khỏi danh sách lớp đang học, mã hết hiệu lực; học sinh vẫn xem lại bài và kết quả cũ

- **AC1-US-CLS-01 (Tạo và sửa lớp): Given** Teacher đã đăng nhập; **When** Teacher tạo lớp "IELTS 7.0 Tối 2-4" với mô tả và band mục tiêu 7.0, sau đó chỉnh sửa mô tả; **Then** lớp được lưu với mã tham gia 6 ký tự duy nhất và cập nhật thông tin mới thành công.
- **AC2-US-CLS-01 (Lưu trữ lớp): Given** lớp đã có dữ liệu bài nộp của học sinh; **When** Teacher chọn Lưu trữ (Archive) lớp; **Then** lớp chuyển sang trạng thái lưu trữ thay vì bị xóa cứng và toàn bộ bài làm của học sinh được giữ nguyên.
- **AC3-US-CLS-01 (Chặn lưu trữ khi còn bài mở): Given** lớp còn lượt làm bài chưa đóng hoặc còn bài được giao chưa qua deadline; **When** Teacher chọn Lưu trữ lớp; **Then** hệ thống từ chối, nêu lý do và lớp vẫn đang hoạt động.
- **AC4-US-CLS-01 (Lớp đã lưu trữ chỉ đọc): Given** lớp đã lưu trữ; **When** Teacher sửa thông tin hoặc tạo buổi học, hoặc Student bấm Bắt đầu làm bài của lớp đó; **Then** hệ thống từ chối và dữ liệu của lớp không thay đổi.
- **AC5-US-CLS-01 (Dữ liệu lớp không hợp lệ): Given** Teacher đang tạo hoặc sửa lớp; **When** bỏ trống tên lớp hoặc nhập band mục tiêu ngoài khoảng 0–9 bước 0,5 (ví dụ 6.3); **Then** hệ thống không lưu, báo lỗi tại ô tương ứng và giữ dữ liệu đã nhập.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-01`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC3–AC5 cho luồng lỗi theo BR-CLS-02 và kiểm tra dữ liệu lớp (đã có trong hệ thống).

**US-CLS-02 – Quản lý và tạo lại mã tham gia 6 ký tự  \[MUST\]**  •  Sprint: Sprint 1  •  UC-02  •  FR-CLS-02

**Là một Teacher**, tôi muốn xem mã tham gia 6 ký tự của lớp và tạo lại mã mới bất kỳ lúc nào, để *kiểm soát người mới vào lớp khi mã cũ bị chia sẻ ngoài ý muốn mà không làm ảnh hưởng học sinh cũ*.

**Ràng buộc & Truy vết:** BR: BR-CLS-03 | Mã 6 ký tự là duy nhất trên hệ thống

- **AC1-US-CLS-02 (Tạo lại mã tham gia): Given** lớp IELTS-7.0 đang có mã K7Q2PA và 15 học sinh; **When** Teacher bấm "Tạo mã mới"; **Then** hệ thống sinh mã mới 6 ký tự khác K7Q2PA; học sinh mới nhập K7Q2PA bị từ chối nhưng 15 học sinh cũ vẫn ở trong lớp.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-02`.

**US-CLS-03 – Tham gia nhiều lớp bằng mã 6 ký tự  \[MUST\]**  •  Sprint: Sprint 1  •  UC-03  •  FR-CLS-03

**Là một Student**, tôi muốn nhập mã lớp 6 ký tự, kiểm tra tên lớp/giáo viên trước khi xác nhận để tham gia một hoặc nhiều lớp, để *vào đúng lớp mình theo học mà không cần giáo viên thêm từng người thủ công*.

**Ràng buộc & Truy vết:** BR: BR-CLS-04..05 | Quan hệ N–N qua Enrollment; chặn ghi danh trùng lần hai

- **AC1-US-CLS-03 (Tham gia lớp hợp lệ): Given** Student đã đăng nhập và có mã K7Q2PA của lớp IELTS-7.0; **When** Student nhập K7Q2PA, xem thông tin lớp/giáo viên và bấm xác nhận; **Then** hệ thống tạo Enrollment và hiển thị lớp IELTS-7.0 trong danh sách lớp của Student (kể cả khi Student đã tham gia lớp khác).
- **AC2-US-CLS-03 (Mã sai hoặc đã đổi): Given** Student nhập mã không tồn tại hoặc mã cũ đã bị thay; **When** Student gửi mã; **Then** hệ thống báo "Mã lớp không hợp lệ" và không tạo bản ghi danh.
- **AC3-US-CLS-03 (Đã ở trong lớp): Given** Student đã tham gia lớp IELTS-7.0; **When** nhập lại mã của lớp đó và xác nhận; **Then** hệ thống mở trang lớp và không tạo bản ghi danh thứ hai.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-03`; tách ý "đã ở trong lớp" của AC2 thành AC3.

**US-CLS-04 – Xem danh sách học sinh và xóa học sinh khỏi lớp  \[MUST\]**  •  Sprint: Sprint 1  •  UC-02  •  FR-CLS-04

**Là một Teacher**, tôi muốn xem danh sách học sinh trong lớp và xóa học sinh không còn theo học (có bước xác nhận), để *duy trì sĩ số lớp chính xác và thu hồi quyền truy cập học liệu của học sinh đã nghỉ*.

**Ràng buộc & Truy vết:** BR: BR-CLS-06 | Đã chốt ngày 28/11/2026 (FRD §10.2 #2): Teacher vẫn giữ điểm cũ, học sinh không còn thấy lớp; không xóa được khi còn Attempt chưa đóng

- **AC1-US-CLS-04 (Xóa học sinh khỏi lớp): Given** Student B đang thuộc lớp IELTS-7.0; **When** Teacher mở danh sách lớp, chọn xóa Student B và xác nhận; **Then** Student B bị xóa khỏi danh sách lớp và không còn thấy lớp, bài được giao hay lịch buổi học của lớp này.
- **AC2-US-CLS-04 (Chặn xóa khi đang thi): Given** Student B có bài đang làm trong lớp; **When** Teacher xóa Student B khỏi lớp; **Then** hệ thống từ chối và giữ nguyên danh sách lớp cho tới khi bài được nộp hoặc tự đóng.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-04`; thêm AC2 chuyển từ `specs/`.

**US-CLS-05 – Tạo lịch buổi học kèm link phòng học trực tuyến  \[MUST\]**  •  Sprint: Sprint 1  •  UC-02  •  FR-CLS-05

**Là một Teacher**, tôi muốn tạo buổi học gồm ngày, giờ bắt đầu, giờ kết thúc và dán đường dẫn Google Meet/Zoom, để *học sinh biết giờ học và có link vào lớp tập trung mà không cần tìm lại tin nhắn Zalo*.

**Ràng buộc & Truy vết:** BR: BR-CLS-07 | Không tích hợp API Meet/Zoom; kiểm tra giờ kết thúc > giờ bắt đầu và URL hợp lệ

- **AC1-US-CLS-05 (Tạo buổi học hợp lệ): Given** Teacher đang quản lý lớp IELTS-7.0; **When** Teacher nhập ngày mai, 19:00–21:00 và link https://meet.google.com/abc-defg-hij; **Then** buổi học được lưu và hiển thị trong lịch học của lớp.
- **AC2-US-CLS-05 (Dữ liệu buổi học không hợp lệ): Given** Teacher tạo buổi học mới; **When** nhập giờ kết thúc ≤ giờ bắt đầu hoặc chuỗi không phải URL hợp lệ; **Then** hệ thống không lưu buổi học và hiển thị lỗi tại ô nhập tương ứng.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-05`.

**US-CLS-06 – Xem lịch buổi học sắp tới và mở link phòng học  \[MUST\]**  •  Sprint: Sprint 1  •  UC-03  •  FR-CLS-06

**Là một Student**, tôi muốn xem lịch các buổi học sắp tới của tất cả lớp mình tham gia và bấm trực tiếp vào link phòng học, để *vào lớp đúng giờ chỉ bằng một lần bấm từ một màn hình duy nhất*.

**Ràng buộc & Truy vết:** BR: BR-CLS-08 | Chỉ hiển thị buổi học của các lớp mà Student đã ghi danh

- **AC1-US-CLS-06 (Xem lịch đa lớp): Given** Student tham gia 2 lớp có buổi học 19:00 hôm nay và 20:00 ngày mai; **When** Student mở mục Lịch học; **Then** cả 2 buổi học hiển thị theo thứ tự thời gian kèm tên lớp và nút bấm mở link Meet/Zoom.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-CLS-06`.

**US-CLS-07 – Viết và xem nhận xét riêng sau buổi học  \[SHOULD\]**  •  Sprint: Backlog (P1-5)  •  UC-02  •  FR-CLS-07

**Là một Teacher**, tôi muốn viết nhận xét riêng cho từng học sinh sau khi buổi học kết thúc để học sinh đó tự xem lại, để *thay thế việc nhắn tin phản hồi rời rạc trên Zalo sau mỗi buổi dạy*.

**Ràng buộc & Truy vết:** BR: BR-CLS-09 | Chỉ mở sau khi buổi học kết thúc; quyền riêng tư chỉ Teacher và đúng Student đó xem được

- **AC1-US-CLS-07 (Ghi nhận xét buổi học): Given** buổi học của lớp IELTS-7.0 đã kết thúc và có Student A; **When** Teacher viết nhận xét riêng cho Student A; **Then** nhận xét được lưu và Student A xem được.
- **AC2-US-CLS-07 (Giữ riêng tư nhận xét): Given** Teacher đã viết nhận xét cho Student A; Student B học cùng lớp; **When** Student B mở buổi học hoặc gọi API xem nhận xét của Student A; **Then** hệ thống từ chối và không trả nội dung nhận xét.
- **AC3-US-CLS-07 (Buổi học chưa kết thúc): Given** buổi học chưa tới giờ kết thúc; **When** Teacher viết nhận xét; **Then** hệ thống không cho lưu và báo chỉ viết được sau khi buổi học kết thúc.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-CLS-07`, thêm hoặc tách ra 2 AC, viết lại câu chữ cho rõ từng kết quả.

## **4. Epic F03: Soạn đề (EXM)**

Epic EXM là một trong hai điểm nhấn kỹ thuật của buổi demo (UC-04). Giáo viên có thể lưu nháp đề bất kỳ lúc nào, soạn đề Reading 1–3 passage với form nhập tự biến đổi theo từng dạng câu hỏi (MCQ, TFNG/YNNG, Điền từ), tự đánh lại số câu liên tục toàn đề và bị hệ thống chặn xuất bản nếu còn bất kỳ câu nào thiếu dữ liệu hoặc đáp án.

**US-EXM-01 – Tạo đề Reading với 1–3 passage và nhóm câu hỏi  \[MUST\]**  •  Sprint: Sprint 1  •  UC-04  •  FR-EXM-01

**Là một Teacher**, tôi muốn tạo đề Reading gồm tiêu đề đề, 1–3 passage (giữ nguyên xuống dòng, chia đoạn khi dán) và các nhóm câu hỏi có đoạn hướng dẫn riêng, để *tái hiện đúng cấu trúc bài thi IELTS Reading chuẩn gồm nhiều đoạn văn và nhóm câu hỏi*.

**Ràng buộc & Truy vết:** BR: BR-EXM-01 | Giới hạn 1–3 passage mỗi đề Reading

- **AC1-US-EXM-01 (Dán passage và tạo nhóm câu): Given** Teacher chọn "Tạo đề Reading"; **When** Teacher nhập tiêu đề, dán nội dung bài đọc nhiều đoạn cho Passage 1 và thêm nhóm câu "Questions 1–5: Do the following statements agree..."; **Then** nội dung passage giữ nguyên ngắt dòng/chia đoạn và nhóm câu hiển thị đúng thứ tự dưới passage.
- **AC2-US-EXM-01 (Quá 3 passage): Given** đề Reading đã có 3 passage; **When** Teacher thêm passage thứ 4; **Then** hệ thống không cho thêm và giữ nguyên nội dung đã nhập.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-EXM-01`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC2 cho giới hạn 3 passage theo BR-EXM-01.

**US-EXM-02 – Soạn câu hỏi Reading với form động theo 3 dạng câu  \[MUST\]**  •  Sprint: Sprint 1  •  UC-04  •  FR-EXM-02

**Là một Teacher**, tôi muốn chọn dạng câu hỏi (Multiple Choice, TFNG/YNNG, Điền từ) để form nhập tự động thay đổi phù hợp và câu mới kế thừa dạng câu trước đó, để *nhập nhanh cả nhóm câu cùng dạng mà không thao tác thừa và không nhập sai định dạng đáp án*.

**Ràng buộc & Truy vết:** BR: BR-EXM-03..04 | MCQ: 2–6 lựa chọn, 1 đúng; TFNG: chọn biến thể TFNG/YNNG; Điền từ: chỗ trống \_\_\_, giới hạn từ, nhiều đáp án

- **AC1-US-EXM-02 (Form đổi theo dạng câu (Scenario SRS)): Given** Teacher đang thêm câu 6 trong nhóm câu hỏi; **When** Teacher chọn dạng "True/False/Not Given"; **Then** form hiển thị ô nhận định, lựa chọn biến thể TFNG/YNNG và 3 nút đáp án; không còn các ô nhập lựa chọn A–D.
- **AC2-US-EXM-02 (Kế thừa dạng câu và cảnh báo đổi dạng): Given** câu 6 là dạng TFNG đã có nội dung; **When** Teacher thêm câu 7 rồi đổi lại dạng câu 6 sang Điền từ; **Then** câu 7 mặc định là TFNG; khi đổi dạng câu 6 đã có dữ liệu, hệ thống hỏi xác nhận trước khi xóa các trường không tương thích.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-EXM-02`.

**US-EXM-03 – Thêm, xóa, sắp xếp câu/nhóm câu và đánh số liên tục  \[MUST\]**  •  Sprint: Sprint 1  •  UC-04  •  FR-EXM-05

**Là một Teacher**, tôi muốn thêm, xóa hoặc đổi thứ tự câu hỏi và nhóm câu để hệ thống tự động đánh lại số thứ tự câu liên tục trong toàn đề, để *không phải sửa số câu thủ công từ Passage 1 sang Passage 3 khi chỉnh sửa đề*.

**Ràng buộc & Truy vết:** BR: BR-EXM-02 | Đánh số liên tục 1..N xuyên suốt các nhóm và các passage

- **AC1-US-EXM-03 (Tự đánh lại số thứ tự câu): Given** đề Reading đang có 13 câu đánh số từ 1 đến 13; **When** Teacher xóa câu số 4 hoặc kéo đổi vị trí nhóm câu; **Then** toàn bộ các câu còn lại tự động cập nhật số thứ tự liên tục từ 1 đến 12 không bị nhảy số hay trùng số.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-EXM-03`.

**US-EXM-04 – Tạo đề Writing Task 2 kèm giới hạn số từ tối thiểu  \[MUST\]**  •  Sprint: Sprint 1  •  UC-04  •  FR-EXM-03

**Là một Teacher**, tôi muốn tạo đề Writing Task 2 gồm tiêu đề, đề bài và cấu hình số từ tối thiểu (mặc định 250 từ), để *giao bài luận chuẩn IELTS để học sinh theo dõi tiến độ độ dài bài viết khi thi*.

**Ràng buộc & Truy vết:** BR: BR-EXM-05 | Số từ tối thiểu mặc định là 250; có thể chỉnh sửa trước khi xuất bản

- **AC1-US-EXM-04 (Tạo đề Writing Task 2): Given** Teacher chọn "Tạo đề Writing"; **When** Teacher nhập tiêu đề, đề bài Task 2 và giữ nguyên số từ tối thiểu mặc định; **Then** hệ thống lưu đề Writing với ngưỡng tối thiểu 250 từ.
- **AC2-US-EXM-04 (Đề bài rỗng): Given** đề Writing chưa có đề bài; **When** Teacher bấm Xuất bản; **Then** hệ thống từ chối và giữ trạng thái Nháp.
- **AC3-US-EXM-04 (Số từ tối thiểu không hợp lệ): Given** Teacher đang soạn đề Writing; **When** nhập số từ tối thiểu bằng 0 hoặc không phải số nguyên dương rồi lưu; **Then** hệ thống không lưu và báo lỗi tại ô số từ tối thiểu.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-EXM-04`; thêm AC2 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC3 cho số từ tối thiểu không hợp lệ (đã có trong hệ thống).

**US-EXM-05 – Lưu nháp, kiểm tra khi xuất bản và khóa sửa đáp án đề đã giao  \[MUST\]**  •  Sprint: Sprint 1  •  UC-04  •  FR-EXM-04

**Là một Teacher**, tôi muốn lưu nháp đề thi bất kỳ lúc nào, chỉ xuất bản khi đủ đáp án/trường bắt buộc và khóa sửa đáp án sau khi đã giao lớp, để *tránh lọt đề lỗi tới học sinh và bảo toàn công bằng điểm số cho các bài đã nộp*.

**Ràng buộc & Truy vết:** BR: BR-EXM-06..07 | Vi phạm xuất bản: đánh dấu toàn bộ câu lỗi và tự cuộn tới câu lỗi đầu tiên

- **AC1-US-EXM-05 (Không xuất bản được đề thiếu đáp án (Scenario SRS)): Given** đề có 1 passage và 13 câu, câu 9 (Điền từ) chưa có đáp án được chấp nhận; **When** Teacher bấm Xuất bản; **Then** hệ thống từ chối, giữ trạng thái Nháp, đánh dấu cảnh báo câu 9 và cuộn màn hình tới câu 9.
- **AC2-US-EXM-05 (Lưu nháp đề chưa đủ): Given** đề còn thiếu đề bài, câu hỏi hoặc đáp án; **When** Teacher bấm Lưu nháp; **Then** hệ thống lưu thành công và giữ trạng thái Nháp.
- **AC3-US-EXM-05 (Khóa sửa sau khi giao): Given** đề đã được giao cho lớp; **When** Teacher mở đề để sửa nội dung, câu hỏi hoặc đáp án; **Then** hệ thống từ chối; chỉ cho sửa tiêu đề.
- **AC4-US-EXM-05 (Xuất bản thành công): Given** đề có đủ nội dung, câu hỏi và đáp án bắt buộc; **When** Teacher bấm Xuất bản; **Then** đề chuyển sang Đã xuất bản và giao được cho lớp.
- **AC5-US-EXM-05 (Sửa đề đã xuất bản nhưng chưa giao): Given** đề Đã xuất bản và chưa giao cho lớp nào; **When** Teacher lưu nội dung mới và đồng ý ở hộp thoại xác nhận; **Then** hệ thống lưu nội dung mới và đề quay về Nháp; không đồng ý thì giữ nguyên đề đã xuất bản.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-EXM-05`; tách ý "khóa sửa sau khi giao" của AC2 thành AC3. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC4 (xuất bản thành công) và AC5 (sửa đề đã xuất bản, chưa giao), cả hai đã có trong hệ thống.

**US-EXM-06 – Hỗ trợ soạn dạng câu Matching Headings  \[SHOULD\]**  •  Sprint: Backlog (P1-6)  •  UC-04  •  FR-EXM-06

**Là một Teacher**, tôi muốn soạn thêm dạng câu hỏi Matching Headings cho đề Reading bên cạnh 3 dạng câu cơ bản, để *bám sát đa dạng các dạng câu hỏi xuất hiện trong đề thi IELTS Reading thực tế*.

**Ràng buộc & Truy vết:** BR: BR-EXM-04 | Kiến trúc dạng câu phải mở rộng sạch, không làm thay đổi hành vi 3 dạng câu MUST

- **AC1-US-EXM-06 (Soạn Matching Headings): Given** Teacher đang soạn đề Reading; **When** Teacher tạo nhóm câu Matching Headings với danh sách tiêu đề và đáp án từng đoạn rồi xuất bản; **Then** đề lưu và xuất bản được, mỗi đoạn được chấm theo đúng đáp án đã nhập.
- **AC2-US-EXM-06 (Thiếu tiêu đề hoặc đáp án): Given** nhóm Matching Headings có một đoạn chưa có đáp án, hoặc danh sách tiêu đề còn trống; **When** Teacher bấm Xuất bản; **Then** hệ thống từ chối, giữ Nháp và đánh dấu đúng câu hoặc ô còn thiếu.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-EXM-06`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

### Bổ sung Sprint 3 (mới) – EXM, theo CR-10

**US-EXM-07 – Soạn đề Listening có audio  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-04  •  FR-EXM-07, 08, 10

**Là một Teacher**, tôi muốn tạo đề Listening gồm 1–4 part, mỗi part có một file audio và các nhóm câu hỏi, để *giao bài nghe cho lớp mà không phải gửi file qua Zalo*.

**Ràng buộc & Truy vết:** BR-EXM-08, 09, 11, BR-MED-01 | NFR-SEC-05, 06

- **AC1-US-EXM-07 (Tải audio hợp lệ): Given** Teacher đang soạn part 1; **When** tải lên file MP3 hoặc M4A, ví dụ dài 7 phút, 4 MB; **Then** hệ thống lưu file, hiện thời lượng và cho nghe thử.
- **AC2-US-EXM-07 (File không hợp lệ): Given** Teacher đang soạn part 1; **When** tải lên file không phải MP3 hay M4A (kể cả PDF đổi đuôi) hoặc file lớn hơn 50 MB; **Then** hệ thống từ chối, báo lỗi tại ô audio và giữ nguyên nội dung đã nhập.
- **AC3-US-EXM-07 (Thiếu audio hoặc đáp án): Given** đề có một part chưa có audio hoặc một câu chưa có đáp án; **When** Teacher bấm Xuất bản; **Then** đề vẫn ở Nháp và part hoặc câu đó được đánh dấu lỗi.
- **AC4-US-EXM-07 (Xuất bản đề Listening): Given** mọi part đã có audio và mọi câu đã có đáp án; **When** Teacher bấm Xuất bản; **Then** đề chuyển sang Đã xuất bản và giao được cho lớp.
- **AC5-US-EXM-07 (Vượt giới hạn cấu trúc): Given** đề đã có 4 part, hoặc một part đã có 10 câu; **When** Teacher thêm part hoặc thêm câu vào part đó; **Then** hệ thống không cho thêm và dữ liệu đã nhập giữ nguyên.
- **AC6-US-EXM-07 (Audio và hình không mở công khai): Given** đề có audio hoặc hình đã được giao cho lớp; **When** người không thuộc lớp và không phải chủ đề xin link file; **Then** hệ thống từ chối; người có quyền chỉ nhận link có thời hạn.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-EXM-07`, thêm hoặc tách ra 3 AC, viết lại câu chữ cho rõ từng kết quả.

**US-EXM-08 – Soạn đề Speaking 3 part  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-04  •  FR-EXM-09, 10

**Là một Teacher**, tôi muốn soạn câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, để *học sinh luyện nói theo đúng cấu trúc bài thi*.

**Ràng buộc & Truy vết:** BR-EXM-10, 11

- **AC1-US-EXM-08 (Soạn đủ 3 part): Given** Teacher tạo đề Speaking; **When** nhập 8 câu Part 1, một thẻ đề có 4 gợi ý và 5 câu Part 3; **Then** hệ thống hiện tổng thời gian làm bài tối thiểu là 14 phút và cho xuất bản.
- **AC2-US-EXM-08 (Thiếu nội dung): Given** thẻ đề Part 2 chưa có chủ đề, hoặc một part chưa có câu hỏi; **When** Teacher bấm Xuất bản; **Then** đề vẫn ở Nháp và part đó được đánh dấu lỗi.
- **AC3-US-EXM-08 (Vượt giới hạn cấu trúc): Given** Part 1 đã có 12 câu, thẻ đề đã có 4 gợi ý hoặc Part 3 đã có 8 câu; **When** Teacher thêm câu hoặc gợi ý vào phần đó; **Then** hệ thống không cho thêm và dữ liệu đã nhập giữ nguyên.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-EXM-08`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

**US-EXM-09 – Soạn đề Writing có Task 1 và Task 2  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-04, UC-06  •  FR-EXM-11, FR-TAKE-16

**Là một Teacher**, tôi muốn soạn đề Writing có Task 1 kèm hình và Task 2, để *học sinh luyện trọn bài Writing 60 phút*.

**Ràng buộc & Truy vết:** BR-EXM-12

- **AC1-US-EXM-09 (Làm hai task): Given** đề có Task 1 kèm hình PNG và Task 2; **When** Student làm bài; **Then** Student chuyển qua lại giữa hai task, mỗi task có ô soạn thảo và bộ đếm từ riêng.
- **AC2-US-EXM-09 (Thiếu hình hoặc đề bài Task 1): Given** Task 1 chưa có hình hoặc chưa có đề bài; **When** Teacher bấm Xuất bản; **Then** đề vẫn ở Nháp và Task 1 được đánh dấu lỗi.
- **AC3-US-EXM-09 (Đề cũ chỉ có Task 2): Given** đề chỉ có Task 2 đã giao trước đây; **When** bản mới được triển khai; **Then** Student làm và Teacher chấm như trước.
- **AC4-US-EXM-09 (Soạn và xuất bản đề hai task): Given** Teacher tạo đề Writing; **When** nhập Task 1 kèm hình PNG hoặc JPG và Task 2 rồi bấm Xuất bản; **Then** đề chuyển sang Đã xuất bản; số từ tối thiểu mặc định là 150 cho Task 1 và 250 cho Task 2.
- **AC5-US-EXM-09 (Hình không hợp lệ): Given** Teacher đang soạn Task 1; **When** tải lên file không phải PNG hay JPG; **Then** hệ thống từ chối, báo lỗi tại ô hình và giữ nguyên nội dung đã nhập.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-EXM-09`, thêm hoặc tách ra 2 AC, viết lại câu chữ cho rõ từng kết quả.

**US-EXM-10 – Thêm dạng câu cho Reading và Listening  \[SHOULD\]**  •  Sprint: Hàng đợi Sprint 3 (mới)  •  UC-04  •  FR-EXM-12, 13, 14

**Là một Teacher**, tôi muốn dùng các dạng matching (trừ Matching Headings, xem US-EXM-06), chọn nhiều đáp án và gắn nhãn hình, để *đề luyện tập sát với đề thi thật*.

**Ràng buộc & Truy vết:** BR-EXM-13

- **AC1-US-EXM-10 (Chấm câu chọn nhiều đáp án): Given** nhóm câu “Choose TWO letters” có 5 lựa chọn; **When** Student chọn 2 lựa chọn; **Then** mỗi đáp án đúng được 1 điểm: đúng cả 2 được 2 điểm, đúng 1 được 1 điểm.
- **AC2-US-EXM-10 (Đề cũ không đổi): Given** đề cũ chỉ có 3 dạng câu ban đầu; **When** dạng mới được bật; **Then** đề cũ hiển thị và chấm như trước.
- **AC3-US-EXM-10 (Chọn quá số lượng): Given** nhóm câu “Choose TWO letters”; **When** Student chọn thêm lựa chọn thứ 3; **Then** hệ thống không nhận lựa chọn thứ 3.
- **AC4-US-EXM-10 (Matching Information và Matching Features): Given** đề có nhóm câu Matching Information hoặc Matching Features; **When** Student nối đáp án và nộp bài; **Then** từng câu được chấm theo đúng đáp án đã nhập.
- **AC5-US-EXM-10 (Gắn nhãn hình): Given** Teacher đã đặt các ô nhãn trên một bản đồ hoặc sơ đồ; **When** Student mở câu đó trong phòng thi; **Then** nhãn hiện đúng vị trí ở 1280 × 720 và Student điền được đáp án cho từng nhãn.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — Matching Headings chỉ đặc tả ở US-EXM-06; story này gồm matching thông tin và đặc điểm, chọn nhiều đáp án, gắn nhãn hình. · v3 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-EXM-10`, thêm hoặc tách ra 3 AC, viết lại câu chữ cho rõ từng kết quả.

## **5. Epic F04: Giao bài & Theo dõi Nộp bài (ASG)**

Epic ASG kết nối đề đã xuất bản với lớp học qua khung thời gian \[thời điểm mở, deadline\] và thời lượng làm bài. Hệ thống kiểm soát chặt cổng vào làm bài phía server, cung cấp 5 trạng thái bài tập rõ ràng cho học sinh và bảng theo dõi tiến độ nộp bài cho giáo viên.

**US-ASG-01 – Giao đề đã xuất bản cho lớp với lịch mở và deadline  \[MUST\]**  •  Sprint: Sprint 1  •  UC-05  •  FR-ASG-01

**Là một Teacher**, tôi muốn chọn một đề Đã xuất bản để giao cho lớp mình sở hữu kèm thời điểm mở, deadline và thời lượng làm bài (phút), để *thiết lập lịch kiểm tra rõ ràng thay cho việc nhắc giờ thủ công trên chat*.

**Ràng buộc & Truy vết:** BR: BR-ASG-01..02 | Chặn giao đề Nháp; kiểm tra deadline > thời điểm mở và thời lượng > 0

- **AC1-US-ASG-01 (Giao bài hợp lệ): Given** Teacher có đề Reading Test 1 ở trạng thái Đã xuất bản và lớp IELTS-7.0; **When** Teacher chọn giao bài với mở 19:00, deadline 22:00, thời lượng 60 phút; **Then** tạo Assignment thành công và bài xuất hiện trong danh sách bài tập của học sinh lớp IELTS-7.0.
- **AC2-US-ASG-01 (Chặn đề Nháp hoặc sai thời gian): Given** đề đang ở trạng thái Nháp hoặc Teacher nhập deadline ≤ thời điểm mở / thời lượng ≤ 0; **When** Teacher bấm Giao bài; **Then** hệ thống từ chối tạo Assignment, nhắc xuất bản đề trước hoặc báo lỗi tại ô nhập tương ứng.
- **AC3-US-ASG-01 (Chưa có bảng band đúng số câu): Given** đề Reading đã xuất bản nhưng hệ thống chưa có bảng quy đổi band cho đúng số câu của đề; **When** Teacher bấm Giao bài; **Then** hệ thống từ chối và đề không bị khóa.
- **AC4-US-ASG-01 (Lớp đã lưu trữ): Given** lớp đã lưu trữ; **When** Teacher giao bài cho lớp đó; **Then** hệ thống từ chối và không tạo Assignment.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-ASG-01`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC3 (chưa có bảng band, BR-ASG-01) và AC4 (lớp đã lưu trữ, BR-CLS-02).

**US-ASG-02 – Đóng/mở cổng làm bài tự động theo khoảng \[mở, deadline\]  \[MUST\]**  •  Sprint: Sprint 1  •  UC-05  •  FR-ASG-02

**Là một Student**, tôi muốn chỉ được phép bắt đầu làm bài trong khoảng \[thời điểm mở, deadline\] và mỗi bài chỉ làm tối đa 1 lần, để *đảm bảo tính kỷ luật của bài thi và công bằng giữa các học sinh trong lớp*.

**Ràng buộc & Truy vết:** BR: BR-ASG-03..04, BR-ASG-07 | \[Đề xuất\] Học sinh ghi danh sau khi giao bài vẫn thấy và làm được bài nếu còn hạn

- **AC1-US-ASG-02 (Cổng đóng ngoài khung giờ (Scenario UC-05)): Given** bài Reading Test 3 có deadline 22:00 và Student B chưa bắt đầu; **When** Student B bấm Bắt đầu lúc 22:01 theo giờ hệ thống (hoặc trước thời điểm mở); **Then** hệ thống từ chối tạo Attempt và giữ nút Bắt đầu ở trạng thái khóa.
- **AC2-US-ASG-02 (Học sinh vào lớp muộn): Given** Assignment đang trong khoảng \[mở, deadline\]; **When** Student mới nhập mã tham gia lớp; **Then** Student mới vẫn thấy Assignment ở trạng thái Đang mở và bấm Bắt đầu được 1 lần.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-ASG-02`.

**US-ASG-03 – Xem danh sách bài được giao kèm 5 trạng thái  \[MUST\]**  •  Sprint: Sprint 1  •  UC-05  •  FR-ASG-03

**Là một Student**, tôi muốn xem danh sách toàn bộ bài được giao của lớp kèm trạng thái hiện tại (Chưa mở / Đang mở / Đã nộp / Đã chấm / Quá hạn), để *nắm ngay bài nào cần làm gấp, bài nào đang chờ chấm và bài nào đã có điểm*.

**Ràng buộc & Truy vết:** BR: BR-ASG-06 | \[Đề xuất\] Điều kiện chuyển đổi 5 trạng thái theo Business Rules BR-ASG-06

- **AC1-US-ASG-03 (Hiển thị đúng 5 trạng thái): Given** Student có 5 bài ở các mốc: chưa tới giờ mở; đang trong hạn chưa nộp; Writing vừa nộp chờ chấm; Reading đã nộp (tự chấm) hoặc Writing đã công bố; qua deadline chưa làm; **When** Student mở danh sách bài được giao; **Then** 5 bài hiển thị lần lượt là Chưa mở, Đang mở, Đã nộp, Đã chấm và Quá hạn.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-ASG-03`.

**US-ASG-04 – Theo dõi danh sách nộp bài của từng bài được giao  \[MUST\]**  •  Sprint: Sprint 1  •  UC-05  •  FR-ASG-04

**Là một Teacher**, tôi muốn xem danh sách toàn bộ học sinh của lớp đối với từng Assignment: ai đã nộp, nộp lúc nào, điểm số và ai chưa nộp, để *nhanh chóng phát hiện học sinh chưa làm bài để nhắc nhở kịp thời*.

**Ràng buộc & Truy vết:** BR: BR-ASG-08 | Chỉ Teacher sở hữu lớp mới xem được danh sách này

- **AC1-US-ASG-04 (Bảng theo dõi nộp bài): Given** lớp có 15 học sinh, 10 em đã nộp bài Reading và 5 em chưa nộp; **When** Teacher mở chi tiết nộp bài của Assignment đó; **Then** hệ thống liệt kê đủ 15 học sinh với thời điểm nộp và band của 10 em đã nộp, cùng trạng thái chưa nộp của 5 em còn lại.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-ASG-04`.

### Bổ sung Sprint 3 (mới) – ASG, theo CR-10

**US-ASG-05 – Giao bài cho cả 4 kỹ năng  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-05  •  FR-ASG-05

**Là một Teacher**, tôi muốn giao đề Listening và Speaking giống như Reading và Writing, để *quản lý mọi bài tập ở một chỗ*.

**Ràng buộc & Truy vết:** BR-ASG-09, 10, BR-ASG-11

- **AC1-US-ASG-05 (Gợi ý thời lượng): Given** đề Listening có tổng audio 30 phút, hoặc đề Speaking đủ 3 part; **When** Teacher mở form giao bài; **Then** thời lượng được điền sẵn mức tối thiểu: 33 phút cho đề Listening này, tổng thời gian chuẩn bị và trả lời cho đề Speaking.
- **AC2-US-ASG-05 (Trạng thái sau khi nộp): Given** Student đã nộp bài Listening và bài Speaking; **When** Student mở danh sách bài; **Then** bài Listening là Đã chấm, bài Speaking là Đã nộp cho tới khi Teacher công bố điểm.
- **AC3-US-ASG-05 (Thời lượng dưới mức tối thiểu): Given** đề cần tối thiểu 33 phút; **When** Teacher nhập 32 phút và giao bài; **Then** hệ thống từ chối và báo lỗi tại ô thời lượng.
- **AC4-US-ASG-05 (Đề Listening chưa có bảng band): Given** đề Listening có số câu chưa có bảng quy đổi band; **When** Teacher giao bài; **Then** hệ thống từ chối và nêu rõ thiếu bảng band.
- **AC5-US-ASG-05 (Bắt đầu sát deadline): Given** thời gian tới deadline ngắn hơn thời lượng tối thiểu của đề; **When** Student bấm Bắt đầu; **Then** hệ thống cảnh báo bài sẽ bị cắt giờ và chỉ tạo lượt làm khi Student xác nhận.
- **AC6-US-ASG-05 (Kỹ năng chưa bật): Given** Listening hoặc Speaking đang tắt; **When** Teacher tạo đề của kỹ năng đó; **Then** hệ thống từ chối và nêu rõ kỹ năng chưa bật; Reading và Writing vẫn chạy như trước.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-ASG-05`, thêm hoặc tách ra 4 AC, viết lại câu chữ cho rõ từng kết quả; dẫn thêm BR-ASG-11.

## **6. Epic F05: Phòng thi Mô phỏng IELTS on Computer (TAKE)**

Epic TAKE là trái tim kỹ thuật của sản phẩm (UC-06), giải quyết hai nỗi đau lớn nhất khi thi thử trên Google Forms: giao diện không giống bài thi IELTS on Computer thật và nguy cơ mất sạch bài làm khi rớt mạng hoặc vô tình tải lại trang. Toàn bộ đồng hồ, mốc kết thúc và tính hợp lệ của câu trả lời đều do server làm chủ, kết hợp lưu cục bộ ≤ 1 giây, đồng bộ ≤ 10 giây và ân hạn nộp bài 30 giây.

**US-TAKE-01 – Bắt đầu Attempt với thời điểm kết thúc do server xác định và ẩn đáp án  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-01

**Là một Student**, tôi muốn bấm Bắt đầu để hệ thống tạo Attempt ghi nhận thời điểm bắt đầu và tính mốc kết thúc theo giờ server mà không gửi kèm đáp án, để *làm bài thi công bằng đúng thời lượng quy định và không thể xem trước đáp án qua trình duyệt*.

**Ràng buộc & Truy vết:** BR: BR-ASG-05, BR-TAKE-02, BR-TAKE-07, BR-ASG-03 | NFR: NFR-TIME-01, NFR-SEC-02 | end\_at = min(start\_at + duration, deadline); không gửi đáp án trong payload đề

- **AC1-US-TAKE-01 (Chặn bởi deadline (Scenario UC-05)): Given** bài có thời lượng 60 phút và deadline 22:00; **When** Student bấm Bắt đầu lúc 21:30 theo giờ hệ thống; **Then** server tạo Attempt với thời điểm kết thúc 22:00 (còn 30 phút) và dữ liệu đề trả về hoàn toàn không chứa đáp án.
- **AC2-US-TAKE-01 (Chống đổi giờ thiết bị (Scenario SRS)): Given** Attempt có thời điểm kết thúc 10:40 theo giờ server; **When** Student chỉnh đồng hồ máy tính lùi 30 phút và gửi câu trả lời/nộp bài lúc 10:41 giờ hệ thống; **Then** đồng hồ không kéo dài thời gian và server từ chối mọi thay đổi sau 10:40.
- **AC3-US-TAKE-01 (Phòng thi hiển thị đề và đồng hồ): Given** lượt làm bài đã được tạo hoặc mở lại; **When** phòng thi tải xong; **Then** đề Reading hoặc Writing hiển thị đúng dạng câu và đồng hồ đếm theo giờ server, không theo giờ máy.
- **AC4-US-TAKE-01 (Lượt làm đã hết giờ hoặc đã đóng): Given** lượt làm bài đã hết giờ hoặc đã đóng; **When** Student bấm Bắt đầu lại; **Then** hệ thống từ chối và không tạo lượt mới; Student xem kết quả thay vì làm tiếp.
- **AC5-US-TAKE-01 (Phiên đăng nhập không đủ thời gian): Given** phiên đăng nhập còn ngắn hơn thời lượng bài cộng 30 giây; **When** Student bấm Bắt đầu lượt mới; **Then** hệ thống yêu cầu đăng nhập lại và chưa tạo lượt làm bài.
- **AC6-US-TAKE-01 (Thông báo khi không vào được): Given** bài chưa mở, đã đóng, đã hết giờ, lớp đã lưu trữ hoặc phiên cần đăng nhập lại; **When** Student mở phòng thi; **Then** quay về trang chi tiết bài với thông báo đúng lý do; nếu cần đăng nhập lại thì nút đổi thành Đăng nhập lại.
- **AC7-US-TAKE-01 (Không kết nối được máy chủ): Given** mạng hoặc máy chủ lỗi; **When** Student mở phòng thi; **Then** thấy màn "Chưa kết nối được máy chủ" kèm nút Thử lại; thử lại không tạo lượt thứ hai.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-01`; thêm AC3–AC7 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-15` / `D-22` — dẫn thêm BR-ASG-03.

**US-TAKE-02 – Làm bài Reading trên giao diện chia đôi và thanh điều hướng câu  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-02, FR-TAKE-03, FR-TAKE-10

**Là một Student**, tôi muốn đọc passage bên trái và trả lời câu hỏi bên phải trên màn hình chia đôi kéo giãn được, có nút đánh dấu "Xem lại" và thanh điều hướng câu ở chân trang, để *làm quen đúng thao tác và bố cục của kỳ thi IELTS Reading trên máy tính*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-01 | NFR: NFR-USA-01 | Hỗ trợ màn hình máy tính ≥ 1280 × 720, font không chân, 2 khung cuộn độc lập

- **AC1-US-TAKE-02 (Bố cục IELTS Reading on Computer): Given** Student đang trong phòng thi Reading trên trình duyệt ≥ 1280×720; **When** Student kéo thanh chia giữa passage và câu hỏi, và cuộn riêng từng khung; **Then** độ rộng hai khung thay đổi mượt, hai khung cuộn độc lập, thanh trên cùng có tên thí sinh và đồng hồ, thanh điều hướng câu ở chân trang.
- **AC2-US-TAKE-02 (Ba trạng thái câu): Given** Student trả lời câu 1, đánh dấu Xem lại câu 2 và bỏ trống câu 3; **When** nhìn thanh điều hướng câu; **Then** ba câu hiện ba trạng thái khác nhau và bấm vào số câu thì nhảy tới đúng câu.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-02`; thêm AC2 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — AC1 bỏ phần ba trạng thái câu và nhảy tới câu vì đã có ở AC2.

**US-TAKE-03 – Làm bài Writing Task 2 với đề bài chia đôi và bộ đếm từ  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-05

**Là một Student**, tôi muốn xem đề bài Writing ở khung bên trái, gõ bài luận ở khung bên phải và theo dõi số từ cập nhật theo thời gian thực, để *kiểm soát độ dài bài viết đạt ngưỡng tối thiểu (ví dụ 250 từ) ngay trong lúc làm bài*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-01 | NFR: NFR-USA-01 | So sánh trực quan với số từ tối thiểu của đề thi

- **AC1-US-TAKE-03 (Bộ đếm từ thời gian thực): Given** Student đang làm bài Writing Task 2; **When** Student gõ hoặc xóa văn bản trong ô soạn thảo bên phải; **Then** bộ đếm từ cập nhật số từ ngay lập tức theo thời gian thực.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-03`.

**US-TAKE-04 – Theo dõi đồng hồ đếm ngược và cảnh báo 5 phút cuối  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-04

**Là một Student**, tôi muốn nhìn thấy đồng hồ đếm ngược trên thanh trên cùng và thấy đồng hồ đổi màu cảnh báo khi còn từ 5 phút trở xuống, để *chủ động phân bổ thời gian kiểm tra lại các câu đánh dấu trước khi hết giờ*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-01..02 | NFR: NFR-TIME-01 | Thời gian đếm ngược lấy theo mốc end\_at của server

- **AC1-US-TAKE-04 (Cảnh báo 5 phút cuối): Given** Student đang làm bài với đồng hồ ở thanh trên cùng; **When** thời gian còn lại giảm xuống ≤ 5 phút; **Then** đồng hồ đổi sang màu cảnh báo trực quan và tiếp tục đếm chính xác tới 00:00.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-04`.

**US-TAKE-05 – Tự lưu câu trả lời cục bộ, làm bài khi mất mạng và tự đồng bộ  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-06

**Là một Student**, tôi muốn mọi thay đổi bài làm tự lưu trên thiết bị trong 1 giây, tiếp tục làm bài bình thường khi mất mạng và tự đồng bộ lên server khi có mạng lại, để *không bị mất bài làm hay gián đoạn tâm lý thi khi mạng internet chập chờn*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-03 | NFR: NFR-REL-01, NFR-REL-02 | Lưu cục bộ ≤ 1s; đồng bộ server ≤ 10s; hiện thanh "Đang offline – bài vẫn được lưu trên máy"

- **AC1-US-TAKE-05 (Tự lưu trực tuyến (NFR-REL-01)): Given** Student đang làm bài Reading trực tuyến; **When** Student trả lời 5 câu hỏi; **Then** trong vòng 1 giây bản lưu trên thiết bị có đủ 5 câu và chậm nhất sau 10 giây server có đủ 5 câu.
- **AC2-US-TAKE-05 (Làm bài khi mất mạng (NFR-REL-02)): Given** Student đang làm bài và kết nối mạng bị ngắt; **When** Student trả lời thêm câu 6 đến 10 rồi có mạng trở lại; **Then** lúc mất mạng giao diện hiện thanh "Đang offline – bài vẫn được lưu trên máy" và trong vòng 10 giây sau khi có mạng lại server có đủ câu 6 đến 10.
- **AC3-US-TAKE-05 (Từ chối riêng câu không hợp lệ): Given** một lần đồng bộ có câu hợp lệ và câu không hợp lệ (sau giờ kết thúc, sai dạng, sai lượt làm); **When** server nhận; **Then** chỉ câu không hợp lệ bị từ chối; các câu hợp lệ vẫn được lưu.
- **AC4-US-TAKE-05 (Chỉ báo đã lưu khi lưu xong): Given** server nhận một lần đồng bộ; **When** trả lời lại máy của Student; **Then** chỉ xác nhận sau khi đã lưu xong, đúng thứ tự câu gửi lên và không chứa đáp án.
- **AC5-US-TAKE-05 (Gửi lại không ghi trùng): Given** một lần đồng bộ đã được lưu nhưng máy chưa nhận phản hồi; **When** máy gửi lại đúng nội dung đó; **Then** server không ghi lần hai và trả lại kết quả đã ghi.
- **AC6-US-TAKE-05 (Xin giữ dữ liệu trên máy): Given** Student mở phòng thi; **When** trang tải xong; **Then** app xin trình duyệt không tự xóa bản lưu trên máy; bị từ chối thì vẫn làm bài bình thường.
- **AC7-US-TAKE-05 (Offline khi còn dưới 5 phút): Given** Student đang offline; **When** thời gian còn lại dưới 5 phút; **Then** thanh thông báo đổi thành cảnh báo cần kết nối lại trước khi hết giờ để bài làm được tính.
- **AC8-US-TAKE-05 (Không lưu được trên máy): Given** trình duyệt không ghi được bản lưu (ví dụ hết dung lượng); **When** Student sửa câu trả lời; **Then** phòng thi báo chưa lưu được trên máy; cảnh báo tự hết khi lưu lại được.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-05`; thêm AC3–AC6 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC7 (offline khi còn dưới 5 phút, BR-TAKE-03) và AC8 (không lưu được trên máy, đã có trong app).

**US-TAKE-06 – Đồng bộ trước khi rời trang và khôi phục Attempt còn hạn  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-07

**Là một Student**, tôi muốn khi lỡ tải lại trang hoặc đăng nhập trên máy khác lúc Attempt còn hạn, hệ thống khôi phục lại đúng bài làm mới nhất và thời gian còn lại theo server, để *không mất công làm lại từ đầu và không bị đặt lại đồng hồ sai quy định*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-04 | NFR: NFR-REL-03 | Ưu tiên bản lưu có thời điểm cập nhật sau cùng; lệch đồng hồ ≤ 2 giây

- **AC1-US-TAKE-06 (Khôi phục sau khi tải lại trang (Scenario SRS)): Given** bài thời lượng 60 phút, deadline 22:00, Student bắt đầu lúc 20:00 và đã trả lời câu 1–5; **When** Student tải lại trang lúc 20:20; **Then** hệ thống cố đồng bộ dữ liệu/thời gian trước khi tải lại, khôi phục đủ câu 1–5 (theo bản cập nhật sau cùng) và đồng hồ hiển thị khoảng 40 phút còn lại (lệch ≤ 2 giây).
- **AC2-US-TAKE-06 (Mở lại trên thiết bị khác): Given** Student đã đồng bộ câu 1–5 trên máy A và Attempt vẫn còn hạn; **When** Student đăng nhập trên máy B và mở lại bài thi đó; **Then** hệ thống mở đúng Attempt đang làm với câu trả lời đã đồng bộ và thời gian còn lại theo giờ server.
- **AC3-US-TAKE-06 (Bản cập nhật sau cùng thắng): Given** hai thiết bị cùng sửa một câu; **When** server nhận hai bản theo thứ tự bất kỳ; **Then** giữ bản có thời điểm cập nhật sau cùng tính theo giờ server.
- **AC4-US-TAKE-06 (Hiện bản mới từ thiết bị khác): Given** thiết bị khác đã lưu câu trả lời mới hơn; **When** máy đang mở đồng bộ câu đó; **Then** giao diện hiện bản mới hơn, trừ câu Student đang gõ dở.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-06`; thêm AC3–AC4 chuyển từ `specs/`.

**US-TAKE-07 – Nộp bài chủ động kèm hộp thoại xác nhận câu chưa làm / số từ  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-08

**Là một Student**, tôi muốn bấm Nộp bài và xem hộp thoại xác nhận nêu rõ số câu chưa trả lời (Reading) hoặc số từ hiện tại (Writing) trước khi nộp hẳn, để *tránh bấm nhầm nộp bài khi còn sót câu hỏi chưa điền*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-05 | \[Đề xuất\] Bài Writing thiếu số từ tối thiểu vẫn cho phép nộp sau khi xác nhận

- **AC1-US-TAKE-07 (Xác nhận nộp bài Reading và Writing): Given** Student đang làm bài Reading còn 3 câu chưa trả lời (hoặc Writing mới viết 190/250 từ); **When** Student bấm Nộp bài; **Then** hộp thoại xác nhận hiển thị rõ "Còn 3 câu chưa trả lời" (hoặc "190/250 từ tối thiểu") để Student chọn Xác nhận nộp hoặc Quay lại làm tiếp.
- **AC2-US-TAKE-07 (Nộp trọn vẹn): Given** Student còn thay đổi chưa đồng bộ; **When** xác nhận nộp bài trước giờ kết thúc; **Then** các thay đổi cuối và việc nộp được lưu cùng lúc; Reading có kết quả ngay, Writing chờ chấm.
- **AC3-US-TAKE-07 (Nộp lại không tạo kết quả khác): Given** bài đã được nộp; **When** máy gửi lại yêu cầu nộp; **Then** server trả đúng kết quả đã lưu, không nộp hay chấm lần hai.
- **AC4-US-TAKE-07 (Vẫn nhận bài chưa đủ): Given** bài Writing thiếu từ hoặc bài Reading còn câu trống; **When** Student xác nhận nộp; **Then** server vẫn nhận bài và tự tính lại số từ.
- **AC5-US-TAKE-07 (Dọn bản nháp sau khi nộp): Given** bài đã nộp thành công hoặc đã đóng; **When** phòng thi nhận phản hồi; **Then** bản nháp trên máy được xóa và màn kết thúc có đường dẫn về trang bài.
- **AC6-US-TAKE-07 (Nộp khi không tới được máy chủ): Given** Student đang ở hộp thoại xác nhận và mất kết nối tới máy chủ; **When** bấm Xác nhận nộp; **Then** hộp thoại vẫn mở với nút Thử nộp lại và bài làm còn nguyên.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-07`; thêm AC2–AC5 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC6 cho trường hợp nộp khi không tới được máy chủ (đã có trong app).

**US-TAKE-08 – Tự động nộp khi hết giờ và tự đóng sau 30 giây ân hạn  \[MUST\]**  •  Sprint: Sprint 2  •  UC-06  •  FR-TAKE-09

**Là một Student**, tôi muốn hệ thống tự động nộp bài khi hết giờ, chấp nhận gói nộp trễ tối đa 30 giây do độ trễ mạng và tự đóng Attempt bằng bản lưu cuối cùng nếu máy bị ngắt kết nối, để *bài làm đến sát giờ hết vẫn được ghi nhận an toàn dù mạng chậm hoặc trình duyệt bị tắt đột ngột*.

**Ràng buộc & Truy vết:** BR: BR-TAKE-06 | NFR: NFR-TIME-02 | Chỉ tính câu trả lời cập nhật trước end\_at; server tự đóng sau end\_at + 30s

- **AC1-US-TAKE-08 (Tự đóng khi đã đóng trình duyệt (Scenario UC-06)): Given** Attempt có thời điểm kết thúc 10:40 và bản đồng bộ cuối lúc 10:35; **When** Student đóng trình duyệt lúc 10:36 và không mở lại; **Then** tới 10:40:30 (sau 30 giây ân hạn), server tự động đóng Attempt bằng bản lưu lúc 10:35 và chấm điểm Reading từ bản đó.
- **AC2-US-TAKE-08 (Nộp trong 30 giây ân hạn): Given** Attempt có thời điểm kết thúc 10:40; **When** gói nộp bài tới server lúc 10:40:20 do trễ mạng; **Then** server chấp nhận nộp bài nhưng chỉ tính các câu trả lời có thời điểm cập nhật trước 10:40:00.
- **AC3-US-TAKE-08 (Từ chối sau ân hạn): Given** đã quá giờ kết thúc hơn 30 giây hoặc bài đã đóng; **When** máy của Student gửi thêm câu trả lời; **Then** server từ chối toàn bộ lần gửi đó.
- **AC4-US-TAKE-08 (Student nộp cùng lúc hệ thống tự đóng): Given** bài vừa hết ân hạn; **When** Student nộp và hệ thống tự đóng cùng lúc; **Then** chỉ một bên hoàn tất và bài không bị chấm hai lần.
- **AC5-US-TAKE-08 (Nhiều máy chủ cùng quét): Given** nhiều máy chủ cùng chạy việc tự đóng bài; **When** cùng gặp một bài quá hạn; **Then** bài chỉ được đóng một lần.
- **AC6-US-TAKE-08 (Màn hình tự nộp khi hết giờ): Given** Student vẫn ở phòng thi; **When** đồng hồ về 0; **Then** bài bị khóa sửa, app tự nộp và thử lại trong 30 giây ân hạn; quá ân hạn thì hiện màn "Đã hết giờ".
- **AC7-US-TAKE-08 (Bài đã đóng ở nơi khác): Given** bài đã được nộp hoặc đóng từ thiết bị khác; **When** máy đang mở phòng thi đồng bộ; **Then** hiện màn "Bài làm đã đóng" và xóa bản nháp trên máy.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-TAKE-08`; thêm AC3–AC7 chuyển từ `specs/`.

### Bổ sung Sprint 3 (mới) – TAKE, theo CR-10

**US-TAKE-09 – Thử loa và tải trước audio  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-06  •  FR-TAKE-11

**Là một Student**, tôi muốn thử loa trước khi vào bài và nghe audio đã tải sẵn, để *bài nghe không bị ngắt khi mạng yếu*.

**Ràng buộc & Truy vết:** BR-TAKE-08 | NFR-REL-05, NFR-PERF-05

- **AC1-US-TAKE-09 (Thử loa): Given** Student ở màn chuẩn bị; **When** bấm Thử loa; **Then** một đoạn âm thanh mẫu được phát và lượt làm bài chưa bắt đầu.
- **AC2-US-TAKE-09 (Mất mạng khi đang nghe): Given** audio đã tải xong; **When** mất mạng giữa part 2; **Then** audio vẫn phát tiếp và câu trả lời được lưu trên máy.
- **AC3-US-TAKE-09 (Audio chưa tải xong): Given** Student đã bắt đầu nhưng audio chưa tải xong hoặc tải lỗi; **When** Student ở phòng thi; **Then** hệ thống chưa cho phát; nếu tải lỗi thì có nút tải lại.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-TAKE-09`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

**US-TAKE-10 – Nghe đúng một lần  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-06  •  FR-TAKE-12

**Là một Student**, tôi muốn audio chạy như phòng thi thật, không tua và không nghe lại, để *quen với áp lực thời gian khi thi*.

**Ràng buộc & Truy vết:** BR-TAKE-09, 10

- **AC1-US-TAKE-10 (Quay lại part đã nghe): Given** part 1 đã phát xong; **When** Student quay lại part 1; **Then** Student sửa được câu trả lời nhưng không phát lại được audio.
- **AC2-US-TAKE-10 (Tải lại trang khi đang nghe): Given** part 2 đã phát đến phút thứ 3; **When** Student tải lại trang hoặc mở thêm tab; **Then** audio tiếp tục từ vị trí xa nhất đã ghi nhận (lệch tối đa 5 giây), không phát lại từ đầu.
- **AC3-US-TAKE-10 (Phát lần lượt các part): Given** Student đang làm bài Listening nhiều part; **When** một part phát xong; **Then** part kế tiếp tự phát; không có nút tạm dừng, tua hay phát lại.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-TAKE-10`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

**US-TAKE-11 – Kiểm tra micro trước khi nói  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-06  •  FR-TAKE-13

**Là một Student**, tôi muốn thử micro và nghe lại giọng mình trước khi bắt đầu, để *không nộp phải bản ghi im lặng*.

**Ràng buộc & Truy vết:** BR-TAKE-11, BR-MED-03 | NFR-USA-03

- **AC1-US-TAKE-11 (Từ chối quyền micro): Given** Student từ chối quyền micro; **When** ở màn chuẩn bị; **Then** nút Bắt đầu bị khóa, màn hình hướng dẫn cách bật micro và lượt làm bài chưa được tạo.
- **AC2-US-TAKE-11 (Chưa đồng ý lưu bản ghi): Given** micro hoạt động; **When** Student chưa đánh dấu đã đọc thông báo về bản ghi giọng nói; **Then** nút Bắt đầu vẫn bị khóa.
- **AC3-US-TAKE-11 (Chuẩn bị đủ): Given** Student đã cấp quyền micro; **When** Student thu thử, nghe lại và đánh dấu đã đọc thông báo; **Then** nút Bắt đầu mở.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-TAKE-11`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

**US-TAKE-12 – Thu âm bài nói theo từng phần  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-06  •  FR-TAKE-14

**Là một Student**, tôi muốn thấy từng câu hỏi, có thời gian chuẩn bị và thu âm câu trả lời, để *luyện nói đúng nhịp của bài thi*.

**Ràng buộc & Truy vết:** BR-TAKE-12

- **AC1-US-TAKE-12 (Thu âm Part 2): Given** Student vào Part 2; **When** thẻ đề hiện ra; **Then** đồng hồ chuẩn bị đếm 60 giây, sau đó hệ thống thu âm tối đa 120 giây.
- **AC2-US-TAKE-12 (Kết thúc sớm một câu): Given** Student nói xong sớm; **When** bấm Xong câu này; **Then** bản ghi được lưu và hệ thống sang câu kế tiếp, không cho thu lại.
- **AC3-US-TAKE-12 (Hết giờ nói của một câu): Given** Student đang trả lời Part 1 (tối đa 45 giây mỗi câu) hoặc Part 3 (tối đa 60 giây mỗi câu); **When** hết thời gian của câu; **Then** hệ thống tự dừng thu, lưu bản ghi và sang câu kế tiếp.
- **AC4-US-TAKE-12 (Hết giờ làm bài khi đang thu): Given** Student đang thu một câu; **When** tới giờ kết thúc bài; **Then** hệ thống dừng thu và phần thu sau giờ kết thúc không được tính.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-TAKE-12`, thêm hoặc tách ra 2 AC, viết lại câu chữ cho rõ từng kết quả.

**US-TAKE-13 – Không mất bản ghi khi mất mạng  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-06  •  FR-TAKE-15

**Là một Student**, tôi muốn bản ghi được giữ trên máy và tự gửi khi có mạng, để *không phải nói lại từ đầu*.

**Ràng buộc & Truy vết:** BR-TAKE-13, 14, BR-TAKE-15 | NFR-REL-04, NFR-TIME-03

- **AC1-US-TAKE-13 (Thu khi mất mạng): Given** Student đang offline và đã thu 3 câu; **When** có mạng trở lại; **Then** cả 3 bản ghi được gửi lên và màn hình hiện Đã gửi cho từng câu.
- **AC2-US-TAKE-13 (Bản ghi tới muộn trong hạn): Given** bài đã hết giờ và còn 1 bản ghi đang gửi; **When** file tới server trong 15 phút sau giờ kết thúc; **Then** bản ghi được tính vào bài nộp.
- **AC3-US-TAKE-13 (Tải lại trang khi đang thu): Given** Student đã thu được 20 giây của một câu; **When** tải lại trang; **Then** phần đã thu được khôi phục, mất tối đa 5 giây cuối.
- **AC4-US-TAKE-13 (Bản ghi quá hạn): Given** bài đã hết giờ; **When** thông tin bản ghi tới server sau giờ kết thúc hơn 30 giây, hoặc file tới sau hơn 15 phút; **Then** bản ghi không được tính và bài vẫn đóng đúng.
- **AC5-US-TAKE-13 (Nộp khi thiếu bản ghi): Given** còn câu chưa có bản ghi; **When** Student nộp bài hoặc hết giờ; **Then** bài vẫn được nộp hoặc tự đóng và câu đó ghi Không có bản ghi.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-TAKE-13`, thêm hoặc tách ra 3 AC, viết lại câu chữ cho rõ từng kết quả; dẫn thêm BR-TAKE-15.

## **7. Epic F06: Chấm bài & Kết quả (GRD)**

Epic GRD tự động hóa hoàn toàn khâu chấm Reading và chuẩn hóa quy trình chấm Writing Task 2 theo 4 tiêu chí IELTS (TR, CC, LR, GRA) với quy tắc làm tròn chuẩn. Đồng thời, hệ thống bảo vệ nghiêm ngặt đáp án trong lúc đang làm bài (`in_progress`, `NFR-SEC-02`), cho phép chủ bài Reading xem đáp án ngay sau khi nộp & chấm (`CR-11`) và tách biệt gợi ý chấm AI (SHOULD) khỏi quyền quyết định điểm cuối cùng của giáo viên.

**US-GRD-01 – Tự động chấm bài Reading và quy đổi band ngay khi nộp  \[MUST\]**  •  Sprint: Sprint 2  •  UC-08  •  FR-GRD-01

**Là một Student**, tôi muốn bài Reading được chấm tự động ngay lúc nộp và quy đổi sang band điểm IELTS từ bảng cấu hình Academic, để *biết ngay kết quả luyện tập của mình mà không phải chờ giáo viên chấm tay từng câu*.

**Ràng buộc & Truy vết:** BR: BR-GRD-01 | \[Đề xuất\] Điền từ bỏ khoảng trắng thừa hai đầu và tính sai nếu vượt giới hạn số từ

- **AC1-US-GRD-01 (Chấm tự động 3 dạng câu Reading): Given** đề Reading gồm MCQ, TFNG/YNNG và Điền từ (giới hạn 2 từ, đáp án "climate change"); **When** Student nộp bài với câu điền từ "  Climate Change  " và một câu vượt 3 từ; **Then** câu "  Climate Change  " được tính đúng, câu vượt giới hạn từ hoặc bỏ trống tính sai, tổng câu đúng quy đổi sang band và chuyển bài sang trạng thái Đã chấm.
- **AC2-US-GRD-01 (Không chấm hai lần): Given** bài Reading đã có kết quả; **When** yêu cầu nộp được gửi lại hoặc bài được tự đóng cùng lúc; **Then** kết quả đã lưu giữ nguyên.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-GRD-01`; thêm AC2 chuyển từ `specs/`.

**US-GRD-02 – Xem kết quả và đáp án từng câu Reading ngay sau khi nộp bài (`CR-11`)  \[MUST\]**  •  Sprint: Sprint 2  •  UC-08  •  FR-GRD-06

**Là một Student**, tôi muốn xem ngay số câu đúng, band và chi tiết đúng/sai từng câu kèm đáp án đúng khi vừa nộp bài Reading, để *rút kinh nghiệm ngay lập tức từ các câu sai*.

**Ràng buộc & Truy vết:** BR: BR-GRD-02 (`CR-11`, `D-18`) | NFR: NFR-SEC-02 | Khi bài đang làm (`in_progress`), payload đề không chứa đáp án và API review bị chặn; chỉ trả đáp án cho chính chủ bài sau khi `submitted` và `graded`.

- **AC1-US-GRD-02 (Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11): Given** bài Reading Test 3 có deadline 22:00 và Student D nộp bài lúc 20:15; **When** Student D mở trang kết quả lúc 20:16 (trước deadline); **Then** thấy ngay số câu đúng, band và từng câu đúng/sai kèm đáp án đúng.
- **AC2-US-GRD-02 (Chặn khi đang làm hoặc không phải chủ bài): Given** bài Reading đang làm, hoặc người gọi không phải chủ bài; **When** mở đề, kết quả hoặc phần xem đáp án; **Then** hệ thống từ chối và không phản hồi nào chứa đáp án hay đúng/sai từng câu.
- **History:** v1 (2026-11-28, Team): khởi tạo — chỉ xem đáp án Reading sau `deadline + 30s` · v2 (2026-12-30, PO Vũ): `CR-11` / `D-18` — xem ngay đáp án từng câu Reading sau khi nộp & chấm, giữ chặn khi `in_progress`. · v3 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-GRD-02`; tách ý "chặn khi đang làm" của AC1 thành AC2.

**US-GRD-03 – Chấm Writing theo rubric 4 tiêu chí trên màn hình chia đôi  \[MUST\]**  •  Sprint: Sprint 2  •  UC-07  •  FR-GRD-02, FR-GRD-03, FR-GRD-04

**Là một Teacher**, tôi muốn chấm bài Writing trên màn hình chia đôi (bài làm + số từ bên trái, form 4 tiêu chí TR, CC, LR, GRA bên phải) với hệ thống tự tính và làm tròn band tổng, để *chấm bài đúng chuẩn IELTS nhanh gọn mà không cần mở song song nhiều tab hoặc tự cộng chia điểm*.

**Ràng buộc & Truy vết:** BR: BR-GRD-03..04 | Mỗi tiêu chí 0–9 bước 0,5 + nhận xét riêng; làm tròn .25 → .5 và .75 → +1.0

- **AC1-US-GRD-03 (Tính và làm tròn band tổng IELTS): Given** Teacher đang chấm bài Writing trên màn hình chia đôi; **When** Teacher nhập TR=6.5, CC=6.5, LR=6.0, GRA=6.0 (trung bình 6.25) hoặc 7, 7, 6.5, 6.5 (trung bình 6.75); **Then** hệ thống tự động tính band tổng lần lượt là 6.5 và 7.0 và ghi nhận thông tin người chấm.
- **AC2-US-GRD-03 (Màn chấm đủ thông tin): Given** bài Writing đã nộp; **When** Teacher sở hữu lớp mở màn chấm; **Then** thấy bài làm không sửa được, số từ và bốn tiêu chí TR, CC, LR, GRA.
- **AC3-US-GRD-03 (Điểm không hợp lệ): Given** Teacher đang chấm bài Writing; **When** gửi điểm ngoài khoảng 0–9 hoặc không theo bước 0,5 (ví dụ 9.5, 6.25); **Then** hệ thống từ chối và không lưu điểm đó.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-GRD-03`; thêm AC2 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC3 cho điểm không hợp lệ theo BR-GRD-03.

**US-GRD-04 – Lưu nháp và công bố điểm Writing cho học sinh  \[MUST\]**  •  Sprint: Sprint 2  •  UC-07  •  FR-GRD-05

**Là một Teacher**, tôi muốn lưu nháp kết quả chấm Writing để chấm tiếp sau và chỉ hiển thị điểm cho học sinh khi bấm Công bố, để *chủ động rà soát lại điểm cả lớp trước khi công bố chính thức*.

**Ràng buộc & Truy vết:** BR: BR-GRD-05 | \[Đề xuất\] Không cho công bố nếu còn tiêu chí trong 4 tiêu chí chưa có điểm; không sửa điểm sau khi công bố (đã chốt theo API contract v1.1)

- **AC1-US-GRD-04 (Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07)): Given** Teacher chấm bài Writing của Student C với đủ 4 tiêu chí (band tổng 7.0) và bấm Lưu nháp; **When** Student C mở bài Writing, sau đó Teacher bấm Công bố; **Then** khi còn Nháp, Student C chỉ thấy trạng thái Đã nộp và không thấy điểm; sau khi Công bố, Student C thấy điểm 4 tiêu chí, nhận xét và band tổng 7.0.
- **AC2-US-GRD-04 (Chặn công bố khi thiếu tiêu chí): Given** Teacher mới nhập 3/4 tiêu chí; **When** Teacher bấm Công bố; **Then** hệ thống từ chối công bố và đánh dấu tiêu chí còn thiếu điểm.
- **AC3-US-GRD-04 (Không sửa sau khi công bố): Given** điểm Writing đã công bố; **When** Teacher gửi điểm hoặc nhận xét mới; **Then** hệ thống từ chối và điểm Student đang thấy giữ nguyên.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-GRD-04`. · v3 (2027-01-01, Quang): `CR-14` / `D-21` — thêm AC3: không sửa điểm sau khi công bố (đã chốt trong API contract v1.1).

**US-GRD-05 – Gợi ý chấm Writing bằng AI chạy nền không chặn chấm tay  \[SHOULD\]**  •  Sprint: Sprint 2 (P1-1)  •  UC-07  •  FR-GRD-07

**Là một Teacher**, tôi muốn bấm "Gợi ý AI" để nhận band dự kiến 4 tiêu chí và danh sách lỗi ngữ pháp/từ vựng kèm trích dẫn mà vẫn chấm tay bình thường trong lúc chờ, để *rút ngắn đáng kể thời gian rà lỗi bài luận trong khi vẫn giữ toàn quyền quyết định điểm*.

**Ràng buộc & Truy vết:** BR: BR-GRD-06, BR-AUTH-08 | NFR: NFR-PERF-02, NFR-SEC-04 | Tiếp nhận ≤ 300 ms; timeout 90s; kiểm tra định dạng/miền 0–9 bước 0,5 và tự thử lại tối đa 2 lần; mọi luồng MUST vẫn chạy khi AI tắt

- **AC1-US-GRD-05 (Gợi ý AI thành công và Teacher chỉnh sửa): Given** Teacher đang mở màn hình chấm Writing và dịch vụ AI hoạt động; **When** Teacher bấm "Gợi ý AI", đợi kết quả rồi sửa điểm GRA từ 6.0 lên 6.5 trước khi công bố; **Then** hệ thống xác nhận tiếp nhận trong ≤ 300 ms, không khóa form nhập tay, hiển thị band dự kiến + lỗi kèm trích dẫn đúng định dạng và chỉ công bố khi Teacher bấm Công bố.
- **AC2-US-GRD-05 (AI lỗi hoặc quá 90 giây (Scenario UC-07)): Given** dịch vụ AI không phản hồi hoặc trả kết quả sai định dạng quá 2 lần thử lại; **When** Teacher bấm "Gợi ý AI" và nhập điểm tay trong lúc chờ; **Then** sau tối đa 90 giây hệ thống báo thất bại kèm nút Thử lại và toàn bộ điểm Teacher đã nhập tay vẫn còn nguyên.
- **AC3-US-GRD-05 (AI không tự quyết định điểm): Given** AI đã trả kết quả; **When** hệ thống lưu kết quả đó; **Then** chỉ lưu dưới dạng gợi ý; không ghi vào điểm hay trạng thái công bố của bài.
- **AC4-US-GRD-05 (Tắt gợi ý AI): Given** gợi ý AI đang tắt; **When** có yêu cầu gợi ý AI; **Then** hệ thống báo tính năng đang tắt và mọi luồng chấm tay vẫn chạy.
- **History:** v1 (2026-11-28, Team): khởi tạo · v2 (2026-12-31, Quang): `CR-13` / `D-20` — đổi mã AC sang dạng `AC<n>-US-GRD-05`; thêm AC3–AC4 chuyển từ `specs/`. · v3 (2027-01-01, Quang): `CR-15` / `D-22` — dẫn thêm BR-AUTH-08.

### Bổ sung Sprint 3 (mới) – GRD, theo CR-10

**US-GRD-06 – Nhận kết quả Listening và xem lại  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-08  •  FR-GRD-08, 09

**Là một Student**, tôi muốn biết band Listening ngay khi nộp và xem đáp án kèm transcript sau hạn, để *hiểu mình nghe sai ở đâu*.

**Ràng buộc & Truy vết:** BR-GRD-07, 08 | NFR-SEC-02

- **AC1-US-GRD-06 (Chấm và quy đổi band): Given** đề 40 câu; **When** Student nộp với 30 câu đúng; **Then** Student thấy 30/40 và band 7.0.
- **AC2-US-GRD-06 (Chưa tới mốc mở đáp án): Given** chưa qua deadline + 30 giây; **When** Student mở kết quả; **Then** không có đáp án và transcript, kể cả trong dữ liệu trả về.
- **AC3-US-GRD-06 (Xem lại sau mốc mở): Given** đã qua deadline + 30 giây; **When** Student mở kết quả; **Then** Student thấy đáp án, transcript và nghe lại được audio.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-GRD-06`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

**US-GRD-07 – Nghe và chấm Speaking  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-07  •  FR-GRD-10

**Là một Teacher**, tôi muốn nghe từng câu trả lời cạnh câu hỏi và chấm FC, LR, GRA, P, để *chấm Speaking không cần hẹn gọi từng học sinh*.

**Ràng buộc & Truy vết:** BR-GRD-09, 10, 11, BR-TAKE-15

- **AC1-US-GRD-07 (Màn chấm Speaking): Given** Student đã nộp đủ 3 part; **When** Teacher mở bài; **Then** câu hỏi và trình phát nằm bên trái, form 4 tiêu chí nằm bên phải, và Teacher nghe lại được nhiều lần.
- **AC2-US-GRD-07 (Thiếu bản ghi): Given** thiếu bản ghi câu 4; **When** Teacher mở bài; **Then** câu 4 hiện Không có bản ghi, các câu khác vẫn nghe và chấm được.
- **AC3-US-GRD-07 (Điểm không hợp lệ): Given** Teacher đang chấm Speaking; **When** nhập điểm ngoài khoảng 0–9 hoặc không theo bước 0,5; **Then** hệ thống từ chối và báo lỗi tại tiêu chí đó.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-GRD-07`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả; dẫn thêm BR-TAKE-15.

**US-GRD-08 – Xem điểm Speaking sau khi công bố  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-07, UC-08  •  FR-GRD-11

**Là một Student**, tôi muốn xem điểm, nhận xét và nghe lại bài nói của mình, để *biết cần sửa gì ở lần sau*.

**Ràng buộc & Truy vết:** BR-GRD-10, 11, BR-TAKE-15, BR-MED-01, BR-MED-02

- **AC1-US-GRD-08 (Chưa công bố): Given** Teacher lưu nháp FC 6.5, LR 6.5, GRA 6, P 6; **When** Student mở bài; **Then** Student chỉ thấy Đã nộp.
- **AC2-US-GRD-08 (Đã công bố): Given** bài có đủ 4 điểm FC 6.5, LR 6.5, GRA 6, P 6; **When** Teacher bấm Công bố; **Then** Student thấy 4 điểm, nhận xét, band 6.5 và nghe lại được bản ghi.
- **AC3-US-GRD-08 (Chưa đủ điều kiện công bố): Given** còn thiếu điểm một tiêu chí, hoặc còn bản ghi đang trong 15 phút chờ; **When** Teacher bấm Công bố; **Then** hệ thống từ chối và nêu rõ lý do.
- **AC4-US-GRD-08 (Không sửa sau khi công bố): Given** điểm Speaking đã công bố; **When** Teacher sửa điểm; **Then** hệ thống từ chối và điểm giữ nguyên.
- **AC5-US-GRD-08 (Xem lại bài thiếu bản ghi): Given** bài đã công bố và có câu thiếu bản ghi; **When** Student mở kết quả; **Then** câu đó hiện Không có bản ghi, các câu khác nghe lại được.
- **AC6-US-GRD-08 (Người khác mở bản ghi): Given** Student A đã nộp bài Speaking; **When** Student khác hoặc Teacher không sở hữu lớp xin link bản ghi, hoặc ai đó mở link đã hết hạn; **Then** hệ thống từ chối; chỉ Student A và Teacher của lớp nhận được link có thời hạn.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-GRD-08`, thêm hoặc tách ra 4 AC, viết lại câu chữ cho rõ từng kết quả; dẫn thêm BR-TAKE-15, BR-MED-01, BR-MED-02.

**US-GRD-09 – Hiện đủ ngữ cảnh khi chấm và xem lại  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-07, UC-08  •  FR-GRD-06, 12

**Là một Teacher / Student**, tôi muốn thấy đề bài cạnh bài làm và thấy đáp án bằng nhãn A, B, C, để *không phải mở lại đề để đối chiếu*.

- **AC1-US-GRD-09 (Đề bài cạnh bài làm): Given** bài Writing đã nộp; **When** Teacher mở màn chấm; **Then** đề bài và số từ tối thiểu hiện cùng bài làm.
- **AC2-US-GRD-09 (Đáp án theo nhãn): Given** đã qua mốc mở đáp án; **When** Student xem câu Multiple Choice; **Then** câu trả lời và đáp án hiện dạng “B. nội dung lựa chọn”, không hiện mã nội bộ.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — cấp mã AC.

**US-GRD-10 – Chấm Writing hai task  \[MUST\]**  •  Sprint: Sprint 3 (mới)  •  UC-07  •  FR-GRD-13

**Là một Teacher**, tôi muốn chấm riêng Task 1 và Task 2 rồi để hệ thống tính band chung, để *không phải tự tính trọng số*.

**Ràng buộc & Truy vết:** BR: BR-GRD-12

- **AC1-US-GRD-10 (Tính band chung): Given** Task 1 có trung bình 6.0 và Task 2 có trung bình 7.0; **When** Teacher công bố; **Then** band chung là 6.5 (Task 2 tính gấp đôi, làm tròn một lần ở cuối); đề chỉ có một task thì band chung là band của task đó.
- **AC2-US-GRD-10 (Thiếu điểm một task): Given** Teacher mới chấm Task 2; **When** bấm Công bố; **Then** hệ thống chặn và chỉ rõ Task 1 còn thiếu tiêu chí.
- **History:** v1 (2026-12-27, PO Vũ): khởi tạo theo `CR-10`. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-GRD-10`; dẫn BR-GRD-12.

**US-GRD-11 – Xem lại bài kèm đề và giải thích  \[SHOULD\]**  •  Sprint: Hàng đợi Sprint 3 (mới)  •  UC-08  •  FR-GRD-14

**Là một Student**, tôi muốn xem lại câu hỏi, đoạn văn và lời giải thích cạnh đáp án, để *tự học từ câu sai*.

- **AC1-US-GRD-11 (Xem lại từng câu): Given** bài Reading đã nộp và chấm (`CR-11`), hoặc bài Listening đã qua deadline + 30 giây; **When** Student chọn câu 7; **Then** màn hình hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích nếu Teacher đã nhập.
- **AC2-US-GRD-11 (Chưa tới mốc mở đáp án): Given** bài Reading đang làm, hoặc bài Listening chưa qua deadline + 30 giây; **When** Student mở màn xem lại; **Then** không có đáp án và giải thích, kể cả trong dữ liệu trả về.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — AC1 đổi mốc mở theo CR-11: bài Reading mở ngay sau khi nộp và chấm, Listening vẫn sau deadline + 30 giây. · v3 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-GRD-11`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

## **8. Epic F07: Trang chủ Học sinh & Thống kê (DSH)**

Epic DSH giúp học sinh không bỏ lỡ lịch học hay hạn nộp bài ngay tại trang chủ (FR-DSH-01, MUST — tương ứng UC-09 đề xuất), đồng thời cung cấp cho giáo viên và học sinh các công cụ phân tích tiến độ, dashboard lớp và xuất bảng điểm CSV ở mức SHOULD để phục vụ theo dõi chất lượng và báo cáo.

**US-DSH-01 – Xem bài sắp đến hạn và buổi học sắp tới trên trang chủ  \[MUST\]**  •  Sprint: Sprint 2  •  UC-09 (đề xuất)  •  FR-DSH-01

**Là một Student**, tôi muốn xem ngay danh sách bài tập sắp đến hạn và các buổi học sắp tới của mọi lớp trên trang chủ sau khi đăng nhập, để *lên kế hoạch làm bài và vào lớp học đúng giờ mà không cần mở từng lớp kiểm tra*.

**Ràng buộc & Truy vết:** BR: BR-DSH-01 | Use Case Specification mục 11 đề xuất bổ sung UC-09 cho nhóm yêu cầu này

- **AC1-US-DSH-01 (Hiển thị trang chủ học sinh): Given** Student tham gia 2 lớp có 2 bài Đang mở sắp hết hạn và 1 buổi học vào tối nay; **When** Student đăng nhập và vào Trang chủ; **Then** trang chủ hiển thị đầy đủ các bài sắp đến hạn (kèm deadline và trạng thái) cùng lịch buổi học sắp tới kèm link phòng học.
- **AC2-US-DSH-01 (Chỉ dữ liệu của lớp mình): Given** có lớp khác mà Student không tham gia hoặc đã bị xóa khỏi lớp; **When** Student mở Trang chủ; **Then** không thấy bài và buổi học của lớp đó.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — cấp mã AC; thêm AC2 về phạm vi dữ liệu (đã có trong spec 009).

**US-DSH-02 – Xem Dashboard tỷ lệ nộp và band trung bình của lớp  \[SHOULD\]**  •  Sprint: Sprint 2 (P1-2)  •  UC-09 (đề xuất)  •  FR-DSH-02

**Là một Teacher**, tôi muốn xem dashboard của lớp hiển thị tỷ lệ nộp bài và band trung bình cho từng bài đã giao trong dưới 1 giây, để *nhận diện nhanh bài nào lớp làm yếu hoặc học sinh hay bỏ bài để điều chỉnh bài giảng*.

**Ràng buộc & Truy vết:** BR: BR-DSH-02, BR-DSH-04 | NFR: NFR-PERF-04 | Đo trên dữ liệu mẫu 50 học sinh × 20 bài; thuộc bước 6 kịch bản demo SRS 7.3

- **AC1-US-DSH-02 (Tải dashboard lớp nhanh và chính xác): Given** lớp thuộc sở hữu của Teacher có dữ liệu nộp bài và điểm đã công bố/tự chấm; **When** Teacher mở Dashboard lớp; **Then** tỷ lệ % đã nộp và band trung bình từng Assignment hiển thị chính xác trong < 1 giây (trên tải mẫu 50 HS × 20 bài).
- **AC2-US-DSH-02 (Không phải chủ lớp): Given** người gọi là Student hoặc Teacher không sở hữu lớp; **When** mở Dashboard của lớp; **Then** hệ thống từ chối và không trả số liệu của lớp.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — cấp mã AC; thêm AC2 về quyền truy cập theo BR-DSH-02. · v3 (2027-01-01, Quang): `CR-15` / `D-22` — dẫn thêm BR-DSH-04.

**US-DSH-03 – Xuất bảng điểm cả lớp ra file CSV  \[SHOULD\]**  •  Sprint: Sprint 2 (P1-3)  •  UC-09 (đề xuất)  •  FR-DSH-04

**Là một Teacher**, tôi muốn xuất toàn bộ bảng điểm của lớp ra file CSV, để *dễ dàng lưu trữ bằng Excel hoặc gửi báo cáo kết quả định kỳ cho trung tâm và phụ huynh*.

**Ràng buộc & Truy vết:** BR: BR-DSH-02 | Chỉ Teacher sở hữu lớp được xuất CSV; giải quyết nhu cầu gián tiếp của SH-08, SH-09

- **AC1-US-DSH-03 (Xuất bảng điểm CSV): Given** Teacher mở bảng điểm của lớp mình sở hữu; **When** Teacher bấm "Xuất CSV"; **Then** trình duyệt tải về file CSV chứa danh sách học sinh và điểm các Assignment tương ứng của lớp đó.
- **AC2-US-DSH-03 (Không phải chủ lớp): Given** người gọi là Student hoặc Teacher không sở hữu lớp; **When** xuất CSV của lớp; **Then** hệ thống từ chối và không trả file.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-14` / `D-21` — cấp mã AC; thêm AC2 về quyền truy cập theo BR-DSH-02.

**US-DSH-04 – Xem biểu đồ tiến bộ band Reading và Writing theo thời gian  \[SHOULD\]**  •  Sprint: Backlog (P1-7)  •  UC-09 (đề xuất)  •  FR-DSH-03

**Là một Student / Teacher**, tôi muốn xem biểu đồ đường thể hiện band Reading và Writing qua từng bài thi của một học sinh, để *nhận thấy sự tiến bộ theo thời gian để duy trì động lực học tập và điều chỉnh chiến lược ôn luyện*.

**Ràng buộc & Truy vết:** BR: BR-DSH-03 | NFR: NFR-PERF-04 | Student chỉ xem của mình; Teacher chỉ xem của học sinh thuộc lớp mình sở hữu (< 1s)

- **AC1-US-DSH-04 (Hiển thị biểu đồ tiến bộ): Given** Student A đã hoàn thành 3 bài Reading và 2 bài Writing đã công bố; **When** Student A hoặc Teacher của lớp mở biểu đồ tiến bộ của Student A; **Then** biểu đồ hiển thị 2 đường band Reading và Writing theo thời gian trong < 1 giây.
- **AC2-US-DSH-04 (Không có quyền xem): Given** người gọi là Student khác hoặc Teacher không sở hữu lớp; **When** mở biểu đồ tiến bộ của Student A; **Then** hệ thống từ chối và không trả số liệu.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-DSH-04`, thêm hoặc tách ra 1 AC, viết lại câu chữ cho rõ từng kết quả.

## **9. Epic F08: Thông báo trong Ứng dụng (NTF)**

Epic NTF (SHOULD, P1-4) bổ sung biểu tượng chuông thông báo ngay trong ứng dụng web để nhắc học sinh khi có bài mới, khi bài Writing có điểm hoặc khi sắp quá deadline 24 giờ. Thông báo qua Email hoặc Zalo nằm ngoài phạm vi MVP.

**US-NTF-01 – Nhận thông báo trong ứng dụng khi có bài mới hoặc có điểm Writing  \[SHOULD\]**  •  Sprint: Backlog (P1-4)  •  Mở rộng UC-05, 07  •  FR-NTF-01

**Là một Student**, tôi muốn nhận thông báo trên biểu tượng chuông trong ứng dụng ngay khi giáo viên giao bài mới hoặc công bố điểm Writing, để *không bỏ sót bài tập mới và biết ngay khi bài luận của mình đã được chấm xong*.

**Ràng buộc & Truy vết:** BR: BR-NTF-01 | Chỉ thông báo trong ứng dụng (in-app), không gửi Email/Zalo

- **AC1-US-NTF-01 (Thông báo bài mới và điểm Writing): Given** Student thuộc lớp IELTS-7.0; **When** Teacher giao Assignment mới hoặc bấm Công bố điểm bài Writing của Student đó; **Then** biểu tượng chuông của Student hiển thị thông báo mới chưa đọc kèm liên kết tới bài tương ứng.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-NTF-01`.

**US-NTF-02 – Nhận nhắc hạn trong ứng dụng trước deadline 24 giờ  \[SHOULD\]**  •  Sprint: Backlog (P1-4)  •  Mở rộng UC-05  •  FR-NTF-02

**Là một Student**, tôi muốn nhận thông báo nhắc hạn trên chuông khi bài được giao còn dưới 24 giờ tới deadline mà tôi chưa nộp, để *kịp thời hoàn thành bài tập trước khi cổng làm bài tự động đóng*.

**Ràng buộc & Truy vết:** BR: BR-NTF-01 | Không gửi nhắc hạn cho học sinh đã nộp bài

- **AC1-US-NTF-02 (Nhắc hạn dưới 24 giờ): Given** Assignment còn 18 giờ đến deadline, Student A chưa nộp và Student B đã nộp; **When** hệ thống kiểm tra nhắc hạn; **Then** Student A nhận được thông báo nhắc hạn trong ứng dụng còn Student B không nhận thông báo này.
- **History:** v1 (2026-11-28, Team): khởi tạo. · v2 (2027-01-01, Quang): `CR-15` / `D-22` — cấp mã `AC<n>-US-NTF-02`.

## **10. Ma trận Truy vết & Phạm vi ngoài MVP**

Bảng dưới đây đối chiếu toàn bộ 56 User Story (45 MUST, 11 SHOULD) với 8 Use Case, 66 yêu cầu chức năng (FR) và các yêu cầu phi chức năng (NFR) trong SRS, đảm bảo không có yêu cầu nào bị bỏ sót trước khi bước vào kiểm thử và nghiệm thu.

| **Mã US** | **Epic** | **Ưu tiên** | **Sprint** | **Use Case** | **Mã FR liên kết** | **Mã NFR chính** |
| --- | --- | --- | --- | --- | --- | --- |
| US-AUTH-01 | F01 · AUTH | MUST | S1 | UC-01 | FR-AUTH-01 | NFR-SEC-01 |
| US-AUTH-02 | F01 · AUTH | MUST | S1 | UC-01 | FR-AUTH-02 | NFR-SEC-01 |
| US-AUTH-03 | F01 · AUTH | MUST | S1 | UC-01 | FR-AUTH-03 | NFR-SEC-02 |
| US-AUTH-04 | F01 · AUTH | SHOULD | S3M (hàng đợi) | UC-01 | FR-AUTH-04 | – |
| US-CLS-01 | F02 · CLS | MUST | S1 | UC-02 | FR-CLS-01 | – |
| US-CLS-02 | F02 · CLS | MUST | S1 | UC-02 | FR-CLS-02 | – |
| US-CLS-03 | F02 · CLS | MUST | S1 | UC-03 | FR-CLS-03 | – |
| US-CLS-04 | F02 · CLS | MUST | S1 | UC-02 | FR-CLS-04 | – |
| US-CLS-05 | F02 · CLS | MUST | S1 | UC-02 | FR-CLS-05 | – |
| US-CLS-06 | F02 · CLS | MUST | S1 | UC-03 | FR-CLS-06 | – |
| US-CLS-07 | F02 · CLS | SHOULD | Backlog | UC-02 | FR-CLS-07 | – |
| US-EXM-01 | F03 · EXM | MUST | S1 | UC-04 | FR-EXM-01 | – |
| US-EXM-02 | F03 · EXM | MUST | S1 | UC-04 | FR-EXM-02 | – |
| US-EXM-03 | F03 · EXM | MUST | S1 | UC-04 | FR-EXM-05 | – |
| US-EXM-04 | F03 · EXM | MUST | S1 | UC-04 | FR-EXM-03 | – |
| US-EXM-05 | F03 · EXM | MUST | S1 | UC-04 | FR-EXM-04 | – |
| US-EXM-06 | F03 · EXM | SHOULD | Backlog | UC-04 | FR-EXM-06 | – |
| US-ASG-01 | F04 · ASG | MUST | S1 | UC-05 | FR-ASG-01 | – |
| US-ASG-02 | F04 · ASG | MUST | S1 | UC-05 | FR-ASG-02 | – |
| US-ASG-03 | F04 · ASG | MUST | S1 | UC-05 | FR-ASG-03 | – |
| US-ASG-04 | F04 · ASG | MUST | S1 | UC-05 | FR-ASG-04 | – |
| US-TAKE-01 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-01 | NFR-TIME-01, NFR-SEC-02 |
| US-TAKE-02 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-02, 03, 10 | NFR-USA-01 |
| US-TAKE-03 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-05 | NFR-USA-01 |
| US-TAKE-04 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-04 | NFR-TIME-01 |
| US-TAKE-05 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-06 | NFR-REL-01, NFR-REL-02 |
| US-TAKE-06 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-07 | NFR-REL-03 |
| US-TAKE-07 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-08 | – |
| US-TAKE-08 | F05 · TAKE | MUST | S2 | UC-06 | FR-TAKE-09 | NFR-TIME-02 |
| US-GRD-01 | F06 · GRD | MUST | S2 | UC-08 | FR-GRD-01 | – |
| US-GRD-02 | F06 · GRD | MUST | S2 | UC-08 | FR-GRD-06 | NFR-SEC-02 |
| US-GRD-03 | F06 · GRD | MUST | S2 | UC-07 | FR-GRD-02, 03, 04 | – |
| US-GRD-04 | F06 · GRD | MUST | S2 | UC-07 | FR-GRD-05 | – |
| US-GRD-05 | F06 · GRD | SHOULD | S2 (P1-1) | UC-07 | FR-GRD-07 | NFR-PERF-02, NFR-SEC-04 |
| US-DSH-01 | F07 · DSH | MUST | S2 | UC-09\* | FR-DSH-01 | – |
| US-DSH-02 | F07 · DSH | SHOULD | S2 (P1-2) | UC-09\* | FR-DSH-02 | NFR-PERF-04 |
| US-DSH-03 | F07 · DSH | SHOULD | S2 (P1-3) | UC-09\* | FR-DSH-04 | – |
| US-DSH-04 | F07 · DSH | SHOULD | Backlog | UC-09\* | FR-DSH-03 | NFR-PERF-04 |
| US-NTF-01 | F08 · NTF | SHOULD | Backlog | UC-05/07\* | FR-NTF-01 | – |
| US-NTF-02 | F08 · NTF | SHOULD | Backlog | UC-05\* | FR-NTF-02 | – |
| US-EXM-07 | F03 · EXM | MUST | S3M | UC-04 | FR-EXM-07, 08, 10 | NFR-SEC-05, 06 |
| US-EXM-08 | F03 · EXM | MUST | S3M | UC-04 | FR-EXM-09, 10 | – |
| US-EXM-09 | F03 · EXM | MUST | S3M | UC-04, 06 | FR-EXM-11, FR-TAKE-16 | – |
| US-EXM-10 | F03 · EXM | SHOULD | S3M (hàng đợi) | UC-04 | FR-EXM-12, 13, 14 | – |
| US-ASG-05 | F04 · ASG | MUST | S3M | UC-05 | FR-ASG-05 | – |
| US-TAKE-09 | F05 · TAKE | MUST | S3M | UC-06 | FR-TAKE-11 | NFR-REL-05, NFR-PERF-05 |
| US-TAKE-10 | F05 · TAKE | MUST | S3M | UC-06 | FR-TAKE-12 | – |
| US-TAKE-11 | F05 · TAKE | MUST | S3M | UC-06 | FR-TAKE-13 | NFR-USA-03 |
| US-TAKE-12 | F05 · TAKE | MUST | S3M | UC-06 | FR-TAKE-14 | – |
| US-TAKE-13 | F05 · TAKE | MUST | S3M | UC-06 | FR-TAKE-15 | NFR-REL-04, NFR-TIME-03 |
| US-GRD-06 | F06 · GRD | MUST | S3M | UC-08 | FR-GRD-08, 09 | NFR-SEC-02 |
| US-GRD-07 | F06 · GRD | MUST | S3M | UC-07 | FR-GRD-10 | NFR-SEC-05 |
| US-GRD-08 | F06 · GRD | MUST | S3M | UC-07, 08 | FR-GRD-11 | NFR-SEC-05 |
| US-GRD-09 | F06 · GRD | MUST | S3M | UC-07, 08 | FR-GRD-06, 12 | – |
| US-GRD-10 | F06 · GRD | MUST | S3M | UC-07 | FR-GRD-13 | – |
| US-GRD-11 | F06 · GRD | SHOULD | S3M (hàng đợi) | UC-08 | FR-GRD-14 | NFR-SEC-02 |

`S3M` là mã của Sprint 3 (mới), khác với `S3` là tuần phát hành 21–25/12/2026.

## **History**

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-28 | Team | Khởi tạo đặc tả User Stories baseline MVP (`US-AUTH`, `US-CLS`, `US-EXM`, `US-ASG`, `US-TAKE`, `US-GRD`, `US-DSH`, `US-NTF`). |
| 1.1 | 2026-12-27 | PO (Vũ) | Áp dụng `CR-10` (Sprint 3 mới): bổ sung User Stories cho Listening, Speaking, Writing Task 1 và hiển thị đáp án nâng cao. |
| 1.2 | 2026-12-30 | PO (Vũ) | Áp dụng `CR-11` / `D-18`: cập nhật `US-GRD-02` mở đáp án từng câu Reading ngay sau khi nộp & chấm (`submitted` + `graded`), giữ chặn khi `in_progress`; bổ sung 2 tầng History theo quy ước mới. |
| 1.3 | 2026-12-31 | PO (Vũ) | Áp dụng `CR-12` / `D-19`: thêm `US-AUTH-04` (trang giới thiệu, form mở ngay trên trang); `US-AUTH-01` đổi tên nút trong AC1 thành "Tạo tài khoản". |
| 1.4 | 2026-12-31 | Quang | Áp dụng `CR-13` / `D-20`: đổi mã AC của 32 User Story (US-AUTH-01..04, US-CLS-01..06, US-EXM-01..05, US-ASG-01..04, US-TAKE-01..08, US-GRD-01..05) sang dạng `AC<n>-<US>`; đưa các tiêu chí chỉ có trong `specs/` vào story; tách AC gộp hai ý ở US-CLS-03, US-EXM-05, US-GRD-02. Hành vi hệ thống không đổi. |
| 1.5 | 2027-01-01 | Quang | Áp dụng `CR-14` / `D-21`: thêm 17 AC cho US-CLS-01, US-EXM-01/04/05, US-ASG-01, US-TAKE-05/07, US-GRD-03/04, US-DSH-01..03; cấp mã cho 5 AC cũ của US-GRD-09, US-DSH-01..03; sửa câu chữ AC2-US-AUTH-01, AC1-US-AUTH-03, AC1-US-TAKE-02, US-EXM-10, US-GRD-11. Hành vi hệ thống không đổi. |
| 1.6 | 2027-01-01 | Quang | Áp dụng `CR-15` / `D-22`: cấp mã AC cho 20 story chưa làm (US-CLS-07, US-EXM-06..10, US-ASG-05, US-TAKE-09..13, US-GRD-06..08, 10, 11, US-DSH-04, US-NTF-01, 02), thêm 32 AC theo FR và BR đã có; US-GRD-05, US-DSH-02, US-ASG-05, US-TAKE-01, 13, US-GRD-07, 08, 10 dẫn thêm BR còn thiếu. Phạm vi và hành vi hệ thống không đổi. |

---

*Tài liệu User Story Specification – EdTech IELTS & SAT (MVP) • Nhóm 11*
