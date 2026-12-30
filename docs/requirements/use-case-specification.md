# **Use Case Specification – Nền tảng luyện thi IELTS**

## **1. Tác nhân và danh sách use case**

MVP có 8 use case, phục vụ 3 tác nhân người dùng và 1 hệ thống ngoài. Tài liệu này mở rộng mục 5 của SRS (bản 19/11/2026): UC-04 và UC-06 giữ nguyên đặc tả của SRS; 6 use case còn lại được viết đầy đủ từ các FR liên quan. Sprint 3 (mới) mở rộng UC-04 đến UC-08 theo CR-10, không thêm use case mới.

**Tác nhân**

| Tác nhân | Loại | Mô tả |
| --- | --- | --- |
| Guest | Người dùng | Người chưa đăng nhập; chỉ xem được trang giới thiệu và form đăng ký / đăng nhập |
| Teacher | Người dùng | Giáo viên sở hữu lớp và đề thi; quản lý lớp, soạn đề, giao bài, chấm bài |
| Student | Người dùng | Học sinh tham gia lớp bằng mã; làm bài được giao, xem kết quả |
| Dịch vụ AI | Hệ thống ngoài | Mô hình ngôn ngữ lớn trả gợi ý chấm Writing (SHOULD); mọi use case vẫn chạy khi dịch vụ này tắt |

**Danh sách use case**

| Mã | Use case | Tác nhân chính | Yêu cầu liên quan |
| --- | --- | --- | --- |
| UC-01 | Đăng ký / đăng nhập | Guest | FR-AUTH-01..04, NFR-SEC-01 |
| UC-02 | Quản lý lớp và buổi học | Teacher | FR-CLS-01, 02, 04, 05, 07 |
| UC-03 | Tham gia lớp bằng mã | Student | FR-CLS-03, 06 |
| UC-04 | Soạn đề 4 kỹ năng | Teacher | FR-EXM-01..14 |
| UC-05 | Giao bài cho lớp | Teacher | FR-ASG-01, 02, 04, 05 |
| UC-06 | Làm bài thi | Student | FR-TAKE-01..16, NFR-REL, NFR-TIME |
| UC-07 | Chấm Writing và Speaking theo rubric | Teacher, Dịch vụ AI | FR-GRD-02..05, 07, 10..13 |
| UC-08 | Xem kết quả và đáp án | Student | FR-GRD-01, 06, 08, 09, 14 |

Mọi use case trừ UC-01 đều có tiền điều kiện chung: người dùng đã đăng nhập, và server kiểm tra vai trò cùng quyền sở hữu trên mọi yêu cầu (FR-AUTH-03).

## **2. Sơ đồ use case**

![sơ đồ use case · 4 tác nhân, 8 use case](../assets/use-case-specification-34-kix-gifq3op0x4rw.png)

sơ đồ use case · 4 tác nhân, 8 use case

## **3. UC-01 – Đăng ký / đăng nhập**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Guest (trở thành Teacher hoặc Student sau khi đăng nhập) |
| Mục tiêu | Có tài khoản đúng vai trò và vào được trang chủ của vai trò đó |
| Tiền điều kiện | Người dùng chưa đăng nhập |
| Hậu điều kiện | Có phiên đăng nhập hợp lệ trong 24 giờ; mật khẩu chỉ được lưu dạng băm có salt |
| Yêu cầu | FR-AUTH-01, 02, 03, 04 (SHOULD); NFR-SEC-01 |

**Luồng chính A – Đăng ký**

1. Guest mở trang giới thiệu và bấm Tạo tài khoản; form đăng ký mở ngay trên trang đó.
1. Guest nhập họ tên, email, mật khẩu và chọn vai trò Teacher hoặc Student.
1. Hệ thống kiểm tra email chưa tồn tại và mật khẩu đủ 8 ký tự.
1. Hệ thống tạo tài khoản, lưu mật khẩu dạng băm và đăng nhập luôn cho người dùng.
1. Hệ thống chuyển tới trang chủ theo vai trò.

**Luồng chính B – Đăng nhập và đăng xuất**

1. Người dùng bấm Đăng nhập trên trang giới thiệu, rồi nhập email và mật khẩu.
1. Hệ thống xác thực, tạo phiên đăng nhập có hạn 24 giờ và chuyển tới trang chủ theo vai trò.
1. Người dùng bấm Đăng xuất; phiên kết thúc và các trang cần đăng nhập không truy cập được nữa.

**Luồng thay thế và ngoại lệ**

- **A1a. Mở thẳng đường dẫn:** Guest mở `/login` hoặc `/register`; form tương ứng hiện sẵn trên trang giới thiệu.
- **A1b. Đóng form:** Guest đóng form thì quay về trang giới thiệu (`/`).
- **A1c. Đã đăng nhập:** người dùng mở `/` thì được chuyển tới trang chủ theo vai trò.
- **A3a. Email đã được dùng:** không tạo tài khoản, báo lỗi tại ô email, giữ các ô đã nhập trừ mật khẩu.
- **A3b. Mật khẩu dưới 8 ký tự:** không tạo tài khoản, báo lỗi tại ô mật khẩu.
- **B2a. Sai email hoặc mật khẩu:** không tạo phiên, hiện một thông báo chung (đề xuất: không nói rõ sai email hay sai mật khẩu).
- **B2b. Phiên hết hạn sau 24 giờ:** yêu cầu tiếp theo bị từ chối và người dùng được đưa về trang Đăng nhập. Nếu đang thi, bài làm vẫn nằm trong bản lưu trên máy và được khôi phục cùng thời gian còn lại theo server sau khi đăng nhập lại (UC-06, luồng 2b); phần chưa đồng bộ chỉ được tính nếu đăng nhập lại và đồng bộ trước thời điểm kết thúc + 30 giây. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi.
- **Truy cập sai vai trò:** Student gọi chức năng của Teacher, hoặc xem lớp mình không tham gia, thì server từ chối dù giao diện đã ẩn nút (FR-AUTH-03).

**Tiêu chí nghiệm thu (đề xuất)**

Scenario: Không đăng ký trùng email
  Given đã có tài khoản với email lan@example.com
  When Guest đăng ký mới với email lan@example.com
  Then hệ thống từ chối và báo lỗi tại ô email
  And số tài khoản trong hệ thống không đổi

Scenario: Phân quyền kiểm tra ở server
  Given Student A không thuộc lớp IELTS-7.0
  When Student A gọi trực tiếp API lấy danh sách học sinh của lớp IELTS-7.0
  Then server trả lỗi không có quyền và không trả dữ liệu lớp

Scenario: Đăng nhập từ trang giới thiệu (CR-12)
  Given Guest đang xem trang giới thiệu
  When Guest bấm Đăng nhập
  Then form đăng nhập mở ngay trên trang đó
  And khi đóng form, Guest vẫn ở trang giới thiệu

**History**

- v1 (2026-11-28, Team): Khởi tạo `UC-01` cho baseline MVP.
- v2 (2026-12-31, PO Vũ): `CR-12` / `D-19` — bước 1 của hai luồng chính bắt đầu từ trang giới thiệu; thêm luồng `A1a`, `A1b`, `A1c`, một kịch bản nghiệm thu và `FR-AUTH-04`. Các bước xác thực giữ nguyên.

## **4. UC-02 – Quản lý lớp và buổi học**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Teacher |
| Mục tiêu | Có lớp với mã tham gia để mời học sinh, và lịch buổi học có link phòng học |
| Tiền điều kiện | Teacher đã đăng nhập |
| Hậu điều kiện | Lớp được lưu với mã 6 ký tự duy nhất; buổi học hiện trong lịch của học sinh trong lớp |
| Yêu cầu | FR-CLS-01, 02, 04, 05; mở rộng FR-CLS-07 (SHOULD) |

**Luồng chính**

1. Teacher chọn "Tạo lớp", nhập tên, mô tả và band mục tiêu.
1. Hệ thống lưu lớp và sinh mã tham gia 6 ký tự.
1. Teacher gửi mã cho học sinh (ngoài hệ thống, ví dụ qua Zalo).
1. Teacher tạo buổi học: ngày, giờ bắt đầu, giờ kết thúc và link Google Meet/Zoom dán tay.
1. Teacher mở danh sách học sinh của lớp để theo dõi ai đã tham gia.

**Luồng thay thế và ngoại lệ**

- **1a. Sửa lớp:** Teacher sửa tên, mô tả, band mục tiêu bất kỳ lúc nào.
- **1b. Lưu trữ (archive) lớp:** lớp chuyển sang trạng thái lưu trữ thay vì bị xóa, dữ liệu bài làm được giữ. Lớp đã lưu trữ ẩn khỏi danh sách lớp đang học của học sinh, mã tham gia hết hiệu lực, không nhận bài giao hay buổi học mới; học sinh vẫn xem lại bài và kết quả cũ (chỉ đọc). Không cho lưu trữ khi lớp còn Attempt chưa đóng hoặc bài được giao chưa qua deadline.
- **2a. Tạo lại mã:** Teacher bấm "Tạo mã mới"; mã cũ không còn dùng để tham gia được, học sinh đã trong lớp không bị ảnh hưởng.
- **4a. Giờ kết thúc không sau giờ bắt đầu, hoặc link không phải URL hợp lệ:** không lưu buổi học, báo lỗi tại ô tương ứng.
- **5a. Xóa học sinh khỏi lớp:** hệ thống hỏi xác nhận; học sinh đó không còn thấy lớp, bài được giao, kết quả và lịch của lớp; Teacher vẫn giữ điểm cũ của học sinh đó. Không cho xóa khi học sinh còn Attempt chưa đóng trong lớp.
- **Mở rộng (SHOULD, FR-CLS-07):** sau khi buổi học kết thúc, Teacher viết nhận xét riêng cho từng học sinh; chỉ học sinh đó xem được.

**Câu hỏi còn mở**

- Đã chốt ngày 28/11/2026: lớp lưu trữ ẩn khỏi danh sách lớp đang học, mã hết hiệu lực; học sinh vẫn xem lại bài và kết quả cũ (BR-CLS-02).
- Đã chốt ngày 28/11/2026: Teacher vẫn giữ điểm cũ, học sinh không còn thấy lớp; không xóa được khi còn Attempt chưa đóng (BR-CLS-06).

**Tiêu chí nghiệm thu (đề xuất)**

Scenario: Tạo lại mã tham gia
  Given lớp IELTS-7.0 có mã K7Q2PA và 15 học sinh
  When Teacher tạo mã mới
  Then lớp có mã mới 6 ký tự khác K7Q2PA
  And một học sinh mới nhập K7Q2PA bị từ chối
  And 15 học sinh cũ vẫn trong lớp

## **5. UC-03 – Tham gia lớp bằng mã**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Student |
| Mục tiêu | Vào lớp của giáo viên và thấy lịch học |
| Tiền điều kiện | Student đã đăng nhập và có mã lớp từ Teacher |
| Hậu điều kiện | Có bản ghi danh (Enrollment) giữa Student và lớp; lớp hiện trong danh sách lớp của Student |
| Yêu cầu | FR-CLS-03, 06 |

**Luồng chính**

1. Student chọn "Tham gia lớp" và nhập mã 6 ký tự.
1. Hệ thống tìm lớp theo mã và hiện tên lớp, tên giáo viên để Student xác nhận.
1. Student xác nhận; hệ thống tạo bản ghi danh.
1. Student xem lịch các buổi sắp tới của mọi lớp mình tham gia.
1. Đến giờ học, Student bấm link phòng học để mở Google Meet/Zoom.

**Luồng thay thế và ngoại lệ**

- **2a. Mã không tồn tại hoặc đã bị tạo lại:** báo "Mã lớp không hợp lệ", không tạo bản ghi danh.
- **2b. Student đã ở trong lớp:** báo đã tham gia và mở trang lớp, không tạo bản ghi danh thứ hai.
- **3a. Student đã học lớp khác:** vẫn tham gia bình thường; một học sinh học được nhiều lớp.

**Tiêu chí nghiệm thu (đề xuất)**

Scenario: Tham gia lớp và thấy lịch học
  Given lớp IELTS-7.0 có mã K7Q2PA và buổi học 19:00 ngày mai
  When Student nhập K7Q2PA và xác nhận
  Then lớp IELTS-7.0 hiện trong danh sách lớp của Student
  And buổi 19:00 ngày mai hiện trong lịch sắp tới, kèm link phòng học

## **6. UC-04 – Soạn đề 4 kỹ năng**

UC-04 là một trong hai điểm nhấn kỹ thuật của bài thuyết trình: form nhập đổi theo dạng câu, và đề thiếu đáp án không thể xuất bản.

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Teacher |
| Mục tiêu | Có một đề Đã xuất bản, đủ đáp án, sẵn sàng giao cho lớp |
| Tiền điều kiện | Teacher đã đăng nhập |
| Hậu điều kiện | Đề ở trạng thái Đã xuất bản; mọi câu đủ trường bắt buộc và có đáp án; số thứ tự câu liên tục toàn đề |
| Yêu cầu | FR-EXM-01..05, 07..11; mở rộng FR-EXM-06, 12, 13, 14 (SHOULD) |

**Luồng chính – Đề Reading**

1. Teacher chọn "Tạo đề Reading" và nhập tiêu đề đề thi.
1. Teacher thêm passage: nhập tiêu đề và dán nội dung bài đọc (giữ nguyên xuống dòng, chia đoạn). Mỗi đề có 1–3 passage.
1. Teacher thêm nhóm câu hỏi và nhập đoạn hướng dẫn (ví dụ "Questions 1–5: Do the following statements agree…").
1. Teacher thêm câu hỏi, chọn dạng câu; hệ thống hiển thị form tương ứng; Teacher nhập nội dung và đáp án.
1. Lặp lại bước 3–4; hệ thống tự đánh số câu liên tục.
1. Teacher bấm Xuất bản; hệ thống kiểm tra đề và chuyển sang trạng thái Đã xuất bản.

**Form nhập theo dạng câu (bước 4)**

| Dạng câu | Nội dung Teacher nhập | Đáp án |
| --- | --- | --- |
| Multiple Choice | Đề câu hỏi và 2–6 lựa chọn A, B, C… | 1 lựa chọn đúng |
| True/False/Not Given | Nhận định và biến thể TFNG hoặc YNNG | 1 trong 3 giá trị |
| Điền từ | Câu có chỗ trống đánh dấu \_\_\_ và giới hạn số từ | Danh sách các cách điền được chấp nhận, không phân biệt hoa thường |

Câu mới mặc định lấy dạng của câu liền trước, để Teacher nhập nhanh cả nhóm câu cùng dạng.

**Luồng chính – Đề Writing Task 2**

1. Teacher chọn "Tạo đề Writing" và nhập tiêu đề.
1. Teacher nhập đề bài và số từ tối thiểu (mặc định 250).
1. Teacher bấm Xuất bản; hệ thống kiểm tra đề bài không rỗng rồi chuyển sang Đã xuất bản.

**Luồng thay thế và ngoại lệ**

- **4a. Teacher đổi dạng của câu đã nhập dữ liệu:** hệ thống hỏi xác nhận vì các trường không tương thích với dạng mới sẽ bị xóa.
- **5a. Thêm, xóa, đổi thứ tự câu hoặc nhóm câu (chỉ khi đề chưa được giao):** hệ thống đánh lại số thứ tự câu liên tục trong toàn đề.
- **5b. Lưu nháp:** Teacher lưu nháp ở bất kỳ bước nào, kể cả khi đề chưa đủ đáp án.
- **6a. Còn câu thiếu trường bắt buộc hoặc thiếu đáp án:** không xuất bản, các câu lỗi được đánh dấu cảnh báo và màn hình cuộn tới câu lỗi đầu tiên.
- **6b. Đề đã được giao cho lớp:** nội dung đề (passage, nhóm câu, câu hỏi, thứ tự câu, đề bài, số từ tối thiểu) và đáp án bị khóa, chỉ tiêu đề còn sửa được, để điểm và câu trả lời của các bài đã nộp không bị lệch; muốn đổi nội dung thì tạo đề mới.
- **Mở rộng (SHOULD, FR-EXM-06):** thêm dạng câu Matching Headings; thêm dạng mới không làm thay đổi các dạng đã có.

**Tiêu chí nghiệm thu (theo SRS)**

Scenario: Form nhập thay đổi theo dạng câu
  Given Teacher đang thêm câu 6
  When Teacher chọn dạng "True/False/Not Given"
  Then form hiển thị ô nhận định, lựa chọn biến thể TFNG/YNNG và 3 nút đáp án
  And không còn các ô nhập lựa chọn A–D

Scenario: Không xuất bản được đề thiếu đáp án
  Given đề có 1 passage và 13 câu, câu 9 (Điền từ) chưa có đáp án được chấp nhận
  When Teacher bấm Xuất bản
  Then hệ thống từ chối và đánh dấu cảnh báo câu 9
  And đề vẫn ở trạng thái Nháp

**Mở rộng Sprint 3 (mới)**

*Đề Listening (FR-EXM-07, 08, 10)*

1. Teacher chọn "Tạo đề Listening", nhập tiêu đề và thêm 1–4 part.
1. Với mỗi part, Teacher tải audio lên; hệ thống kiểm tra file, hiện thời lượng và cho nghe thử. Teacher có thể nhập transcript.
1. Teacher thêm nhóm câu Multiple Choice hoặc Điền từ như đề Reading.
1. Teacher bấm Xuất bản; hệ thống kiểm tra mọi part có audio và mọi câu có đáp án.

*Đề Speaking (FR-EXM-09, 10)*

1. Teacher nhập câu hỏi Part 1, thẻ đề Part 2 (chủ đề và tối đa 4 gợi ý) và câu hỏi Part 3.
1. Hệ thống hiện tổng thời gian làm bài tối thiểu.
1. Teacher bấm Xuất bản; hệ thống kiểm tra mọi part có câu hỏi và Part 2 có chủ đề.

*Đề Writing hai task (FR-EXM-11)*

1. Teacher thêm Task 1 (đề bài, một hình PNG hoặc JPG), Task 2 hoặc cả hai.
1. Hệ thống chỉ cho xuất bản khi mọi task có đề bài và Task 1 có hình.

*Ngoại lệ*

- **L2a. File sai loại hoặc quá dung lượng:** từ chối, báo lỗi tại ô file và giữ nội dung đã nhập.
- **Thiếu audio, chủ đề hoặc hình khi xuất bản:** đề vẫn ở Nháp, phần thiếu được đánh dấu lỗi.

## **7. UC-05 – Giao bài cho lớp**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Teacher |
| Mục tiêu | Học sinh trong lớp có một bài phải làm trong khung giờ xác định; Teacher theo dõi được ai đã nộp |
| Tiền điều kiện | Teacher sở hữu lớp và có ít nhất một đề Đã xuất bản (UC-04) |
| Hậu điều kiện | Có một Assignment gắn đề với lớp; bài hiện trong danh sách của mọi học sinh trong lớp |
| Yêu cầu | FR-ASG-01..05 |

**Luồng chính**

1. Teacher chọn một đề Đã xuất bản và bấm "Giao cho lớp".
1. Teacher chọn lớp, nhập thời điểm mở, deadline và thời lượng làm bài (phút).
1. Hệ thống kiểm tra dữ liệu và tạo Assignment.
1. Học sinh trong lớp thấy bài với trạng thái Chưa mở hoặc Đang mở.
1. Teacher mở danh sách nộp bài: ai đã nộp, nộp lúc nào, điểm, ai chưa nộp.

**Quy tắc nghiệp vụ**

- Ngoài khoảng \[mở, deadline\], hệ thống không cho bắt đầu làm bài; cổng tự đóng khi quá deadline.
- Thời điểm kết thúc của một lượt làm là mốc sớm hơn giữa (lúc bắt đầu + thời lượng) và deadline. Ví dụ: thời lượng 60 phút, deadline 22:00, học sinh bắt đầu lúc 21:30 thì chỉ có 30 phút.
- Mỗi học sinh có tối đa 1 Attempt cho mỗi bài được giao.
- Đề đã giao thì bị khóa nội dung và đáp án (UC-04, luồng 6b).

**Trạng thái bài được giao mà Student thấy (FR-ASG-03; cột "Khi nào" là cách hiểu đề xuất, SRS chỉ liệt kê tên trạng thái)**

| Trạng thái | Khi nào |
| --- | --- |
| Chưa mở | Trước thời điểm mở |
| Đang mở | Trong khoảng \[mở, deadline\] và chưa nộp |
| Đã nộp | Đã nộp, chưa có điểm công bố (bài Writing hoặc Speaking chờ chấm) |
| Đã chấm | Reading hoặc Listening đã tự chấm, hoặc Writing, Speaking đã được công bố |
| Quá hạn | Qua deadline mà chưa bắt đầu làm |

**Luồng thay thế và ngoại lệ**

- **1a. Đề còn ở trạng thái Nháp:** không cho giao; hệ thống nhắc xuất bản đề trước. Đề Reading chưa có bảng quy đổi cho đúng số câu cũng không giao được.
- **3a. Deadline không sau thời điểm mở, hoặc thời lượng không phải số phút dương:** không tạo Assignment, báo lỗi tại ô tương ứng.
- **5a. Học sinh tham gia lớp sau khi bài đã được giao:** vẫn thấy bài và làm được nếu còn trong khoảng \[mở, deadline\] (đề xuất, cần nhóm xác nhận).

**Câu hỏi còn mở**

- Đã chốt ngày 01/12/2026 theo API contract v1.1: không hỗ trợ gia hạn deadline hoặc hủy bài đã giao trong MVP.

**Tiêu chí nghiệm thu (đề xuất)**

Scenario: Cổng làm bài đóng sau deadline
  Given bài Reading Test 3 có deadline 22:00 và Student B chưa bắt đầu
  When Student B bấm Bắt đầu lúc 22:01 theo giờ hệ thống
  Then hệ thống từ chối và không tạo Attempt
  And bài hiển thị trạng thái Quá hạn

Scenario: Thời gian làm bài bị chặn bởi deadline
  Given bài có thời lượng 60 phút và deadline 22:00
  When Student bắt đầu lúc 21:30
  Then đồng hồ hiển thị 30 phút còn lại

**Mở rộng Sprint 3 (mới) (FR-ASG-05)**

- Form giao bài điền sẵn thời lượng tối thiểu cho Listening và Speaking và không nhận số nhỏ hơn (BR-ASG-09).
- Đề Listening chưa có bảng band cho đúng số câu thì không giao được.
- Nếu Student bắt đầu khi thời gian còn lại ngắn hơn thời lượng tối thiểu, hệ thống cảnh báo bài sẽ bị cắt và chỉ tạo lượt làm khi Student xác nhận (BR-ASG-11).

## **8. UC-06 – Làm bài thi**

UC-06 là điểm nhấn kỹ thuật chính: học sinh không mất bài khi mất mạng, và không gian lận được thời gian bằng cách đổi giờ máy.

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Student |
| Mục tiêu | Hoàn thành và nộp bài đúng giờ, không mất câu trả lời khi mất mạng |
| Tiền điều kiện | Student thuộc lớp được giao; thời điểm hiện tại nằm trong khoảng \[mở, deadline\]; chưa có Attempt đã nộp |
| Hậu điều kiện | Attempt đã đóng với bản trả lời cuối cùng trước thời điểm kết thúc; bài Reading đã có điểm, bài Writing chờ chấm (UC-07) |
| Yêu cầu | FR-TAKE-01..16; NFR-REL-01..05, NFR-TIME-01..03, NFR-SEC-02, 05, 06, NFR-USA-01, 03; NFR-PERF-03, 05 (SHOULD) |

**Luồng chính**

1. Student bấm Bắt đầu; hệ thống tạo Attempt, ghi thời điểm bắt đầu và hiển thị đề (không kèm đáp án) cùng thời gian còn lại.
1. Student trả lời; mỗi thay đổi được lưu ngay trên thiết bị và đồng bộ lên hệ thống (NFR-REL-01).
1. Student bấm Nộp bài và xác nhận qua hộp thoại hiển thị số câu chưa trả lời.
1. Hệ thống chấm tự động phần Reading và hiển thị số điểm (chuyển sang UC-08).

**Giao diện phòng thi (bước 1–2)**

| Thành phần | Reading | Writing Task 2 |
| --- | --- | --- |
| Bố cục | Passage bên trái, câu hỏi bên phải; kéo thanh chia để đổi độ rộng; mỗi bên cuộn độc lập | Đề bài bên trái, ô soạn thảo bên phải |
| Thanh trên cùng | Tên thí sinh và đồng hồ đếm ngược; đổi màu cảnh báo khi còn 5 phút | Như Reading |
| Thanh dưới cùng | Điều hướng câu: đã trả lời / chưa trả lời / đánh dấu xem lại; bấm để nhảy tới câu | Không có |
| Công cụ | Đánh dấu "Xem lại" cho từng câu | Bộ đếm từ cập nhật theo thời gian thực |

Bố cục bám theo IELTS on Computer, font không chân, chỉ hỗ trợ máy tính từ 1280 × 720.

**Luồng thay thế và ngoại lệ**

- **1a. Ngoài khoảng \[mở, deadline\] hoặc đã nộp bài này:** nút Bắt đầu bị khóa, không tạo Attempt.
- **1b. Thời điểm kết thúc:** hệ thống đặt thời điểm kết thúc là mốc sớm hơn giữa (lúc bắt đầu + thời lượng) và deadline. Đồng hồ đếm về mốc này theo giờ hệ thống, không theo giờ máy (NFR-TIME-01).
- **2a. Mất mạng:** tiếp tục làm bài, lưu cục bộ, giao diện hiện thanh "Đang offline – bài vẫn được lưu trên máy"; có mạng lại thì tự đồng bộ. Câu trả lời offline chỉ được tính nếu đồng bộ trước thời điểm kết thúc + 30 giây; khi còn dưới 5 phút mà vẫn offline, giao diện cảnh báo cần kết nối lại (NFR-REL-02, NFR-TIME-02).
- **2b. Tải lại trang hoặc mở bài trên máy khác khi Attempt còn hạn:** trước khi tải lại, hệ thống cố gắng đồng bộ bài làm lên server. Khi vào lại đúng Attempt cũ còn hạn thì khôi phục câu trả lời và thời gian còn lại theo giờ server (FR-TAKE-07). Nếu bản lưu trên thiết bị và bản đã đồng bộ khác nhau, hệ thống giữ bản được cập nhật sau cùng (NFR-REL-03).
- **3a. Hết giờ:** bài được tự động nộp. Nếu thiết bị mất kết nối hoặc đã đóng, hệ thống vẫn tự đóng Attempt sau 30 giây ân hạn, bằng bản lưu cuối cùng có trước thời điểm kết thúc (FR-TAKE-09, NFR-TIME-02).
- **3b. Bài nộp đến trong 30 giây ân hạn:** hệ thống nhận, nhưng chỉ tính các câu trả lời có thời điểm cập nhật trước thời điểm kết thúc (theo giờ server, NFR-TIME-01).
- **3c. Bài Writing chưa đủ số từ tối thiểu:** vẫn nộp được (đề xuất); hộp thoại xác nhận nêu số từ hiện tại so với số từ tối thiểu.

**Quy tắc bảo mật**

- Dữ liệu đề gửi tới Student trong lúc làm bài không chứa đáp án (NFR-SEC-02).
- Thời điểm kết thúc và việc chấp nhận câu trả lời do server quyết định; client chỉ hiển thị (NFR-TIME-01, NFR-TIME-02).

**Tiêu chí nghiệm thu (theo SRS)**

Scenario: Đồng bộ và khôi phục bài sau khi tải lại trang
  Given bài có thời lượng 60 phút, deadline 22:00
  And Student bắt đầu lúc 20:00 và đã trả lời câu 1 đến 5
  When Student tải lại trang lúc 20:20
  Then hệ thống cố gắng đồng bộ câu trả lời lên server trước khi tải lại
  And câu 1 đến 5 hiển thị đúng câu trả lời đã chọn (ưu tiên bản cập nhật sau cùng)
  And đồng hồ hiển thị thời gian còn lại theo giờ server khoảng 40 phút
  And đồng hồ không bị đặt lại về 60 phút (lệch ≤ 2 giây)

Scenario: Không gian lận được bằng cách đổi giờ máy
  Given Attempt có thời điểm kết thúc là 10:40 theo giờ hệ thống
  When Student chỉnh giờ máy lùi 30 phút và nộp bài lúc 10:41 giờ hệ thống
  Then hệ thống từ chối các câu trả lời thay đổi sau 10:40
  And Attempt được chấm bằng bản lưu cuối cùng trước 10:40

Scenario: Nhận bài trong 30 giây ân hạn
  Given Attempt có thời điểm kết thúc là 10:40 theo giờ hệ thống
  When một gói câu trả lời đến server lúc 10:40:20, gồm thay đổi lúc 10:39:50 và lúc 10:40:10
  Then hệ thống tính thay đổi lúc 10:39:50 và từ chối thay đổi lúc 10:40:10
  And gói đến server lúc 10:40:31 bị từ chối toàn bộ

**Tiêu chí nghiệm thu bổ sung (đề xuất)**

Scenario: Làm bài tiếp khi mất mạng
  Given Student đang làm bài Reading và mạng bị ngắt
  When Student trả lời thêm câu 6 đến 10 rồi có mạng lại
  Then trong lúc mất mạng giao diện hiện thanh "Đang offline"
  And trong vòng 10 giây sau khi có mạng, server có đủ câu trả lời 6 đến 10

Scenario: Tự đóng bài khi học sinh đã đóng trình duyệt
  Given Attempt có thời điểm kết thúc 10:40 và bản đồng bộ cuối cùng lúc 10:35, sau đó Student không thay đổi câu trả lời
  When Student đóng trình duyệt lúc 10:36 và không mở lại
  Then lúc 10:40:30 hệ thống đóng Attempt bằng bản lúc 10:35
  And bài Reading có điểm tính từ bản đó

**Mở rộng Sprint 3 (mới)**

*Bài Listening (FR-TAKE-11, 12)*

1. Student thử loa ở màn chuẩn bị rồi bấm Bắt đầu.
1. Trình duyệt tải xong toàn bộ audio rồi mới phát lần lượt từng part.
1. Student trả lời trong khi nghe, sửa được câu của part đã nghe nhưng không phát lại được audio.
1. Student nộp bài; hệ thống chấm tự động (UC-08).

*Bài Speaking (FR-TAKE-13, 14, 15)*

1. Student cấp quyền micro, thu thử, nghe lại và xác nhận thông báo về bản ghi; lúc đó nút Bắt đầu mới mở.
1. Hệ thống hiện từng câu hỏi, đếm thời gian chuẩn bị (Part 2) và thu âm.
1. Hết giờ hoặc khi Student bấm Xong câu này, bản ghi được lưu trên máy, gửi lên server và hệ thống sang câu kế.
1. Student nộp bài; bài chờ Teacher chấm (UC-07).

*Bài Writing hai task (FR-TAKE-16)*

- Student chuyển qua lại giữa Task 1 và Task 2; mỗi task có ô soạn thảo và bộ đếm từ riêng.

*Ngoại lệ*

- **Tải lại trang khi đang nghe:** audio tiếp tục từ vị trí đã ghi nhận, lệch tối đa 5 giây.
- **Từ chối micro:** nút Bắt đầu bị khóa, không tạo Attempt.
- **Mất mạng khi đang thu âm:** bản ghi giữ trên máy và tự gửi khi có mạng.
- **Bản ghi đến muộn:** thông tin bản ghi phải tới server trước giờ kết thúc + 30 giây; file được chờ thêm tối đa 15 phút sau giờ kết thúc. Quá mốc này câu đó hiện Không có bản ghi.

## **9. UC-07 – Chấm Writing và Speaking theo rubric**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Teacher (chính); Dịch vụ AI (phụ, chỉ ở luồng mở rộng) |
| Mục tiêu | Bài Writing có điểm 4 tiêu chí, band tổng và nhận xét, được công bố cho học sinh |
| Tiền điều kiện | Teacher sở hữu lớp; có ít nhất một Attempt Writing đã nộp (UC-06) |
| Hậu điều kiện | Có kết quả chấm (WritingGrade) ở trạng thái Nháp hoặc Đã công bố, ghi người chấm |
| Yêu cầu | FR-GRD-02..05, 10..13, NFR-SEC-05; mở rộng FR-GRD-07, NFR-PERF-02, NFR-SEC-04 (SHOULD) |

**Luồng chính**

1. Teacher mở danh sách nộp bài của một bài Writing (UC-05) và chọn một bài.
1. Hệ thống hiển thị màn hình chia đôi: bài làm kèm số từ bên trái, form chấm bên phải.
1. Teacher nhập điểm 0–9 bước 0,5 và nhận xét cho từng tiêu chí TR, CC, LR, GRA.
1. Hệ thống tính band tổng bằng trung bình 4 tiêu chí, làm tròn theo quy tắc IELTS.
1. Teacher bấm Công bố; học sinh thấy điểm và nhận xét (UC-08).

**Quy tắc làm tròn band tổng (FR-GRD-04)**

Trung bình được làm tròn về nửa band gần nhất; .25 làm tròn lên .5, .75 làm tròn lên số nguyên kế tiếp. Các ví dụ dưới đây dùng được làm unit test.

| TR | CC | LR | GRA | Trung bình | Band tổng |
| --- | --- | --- | --- | --- | --- |
| 6.5 | 6 | 6 | 6 | 6.125 | 6.0 |
| 6.5 | 6.5 | 6 | 6 | 6.25 | 6.5 |
| 7 | 6.5 | 6.5 | 6.5 | 6.625 | 6.5 |
| 7 | 7 | 6.5 | 6.5 | 6.75 | 7.0 |

**Luồng thay thế và ngoại lệ**

- **5a. Lưu nháp:** Teacher lưu nháp để chấm tiếp sau; học sinh chưa thấy gì.
- **5b. Còn tiêu chí chưa có điểm:** không cho công bố, đánh dấu tiêu chí còn thiếu (đề xuất).
- **Mở rộng (SHOULD) – Gợi ý AI, chèn sau bước 2:**
    1. Teacher bấm "Gợi ý AI"; hệ thống xác nhận đã tiếp nhận trong vòng 300 ms và hiện trạng thái đang xử lý. Teacher vẫn chấm tay được trong lúc chờ.
    1. Hệ thống gửi bài làm tới Dịch vụ AI và kiểm tra kết quả trả về: đúng định dạng, band trong khoảng 0–9 bước 0,5.
    1. Hệ thống hiển thị band dự kiến cho 4 tiêu chí và danh sách lỗi ngữ pháp, từ vựng kèm trích dẫn từ bài.
    1. Teacher chấp nhận hoặc sửa từng điểm rồi tiếp tục từ bước 4. AI không bao giờ tự công bố điểm.
- **AI-a. Kết quả AI sai định dạng:** tự thử lại tối đa 2 lần rồi báo lỗi (NFR-SEC-04).
- **AI-b. Quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại) hoặc dịch vụ AI không hoạt động:** báo thất bại và cho thử lại; Teacher chấm tay theo luồng chính (NFR-PERF-02).

**Câu hỏi còn mở**

- Đã chốt ngày 01/12/2026 theo API contract v1.1: không sửa điểm sau khi công bố trong MVP.

**Tiêu chí nghiệm thu (đề xuất)**

Scenario: Học sinh chỉ thấy điểm Writing sau khi công bố
  Given Teacher đã chấm bài của Student C với TR 7, CC 7, LR 6.5, GRA 6.5 và lưu nháp
  When Student C mở bài Writing đó
  Then Student C thấy trạng thái Đã nộp và không thấy điểm
  When Teacher bấm Công bố
  Then Student C thấy 4 điểm thành phần, nhận xét và band tổng 7.0

Scenario: AI lỗi không chặn việc chấm
  Given dịch vụ AI không phản hồi
  When Teacher bấm Gợi ý AI và nhập điểm tay trong lúc chờ
  Then sau 90 giây hệ thống báo thất bại kèm nút Thử lại
  And các điểm Teacher đã nhập vẫn còn nguyên

**Mở rộng Sprint 3 (mới)**

*Chấm Speaking (FR-GRD-10, 11)*

1. Teacher mở bài Speaking; câu hỏi và trình phát ở bên trái, form FC, LR, GRA, P ở bên phải.
1. Teacher nghe bản ghi, nhập điểm và nhận xét, lưu nháp hoặc công bố.
1. Hệ thống không cho công bố khi thiếu tiêu chí hoặc khi còn bản ghi đang trong 15 phút chờ.

*Chấm Writing (FR-GRD-12, 13)*

- Đề bài và số từ tối thiểu hiện cạnh bài làm.
- Đề hai task được chấm riêng từng task (Task 1 dùng TA thay TR). Band chung = (trung bình Task 1 + 2 × trung bình Task 2) / 3, làm tròn một lần. Thiếu điểm một task thì không công bố được.

## **10. UC-08 – Xem kết quả và đáp án**

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Student |
| Mục tiêu | Biết điểm của mình và học từ câu sai |
| Tiền điều kiện | Student đã nộp bài (UC-06) |
| Hậu điều kiện | Không đổi dữ liệu; chỉ đọc |
| Yêu cầu | FR-GRD-01, 06, 08, 09; NFR-SEC-02, 05; mở rộng FR-GRD-14 (SHOULD) |

**Luồng chính – Bài Reading (`CR-11`)**

1. Ngay khi Student nộp, hệ thống đếm số câu đúng và quy đổi ra band theo bảng quy đổi cấu hình ứng với số câu của đề (đề 40 câu dùng bảng Academic; đề số câu khác dùng bảng riêng đã được nhóm xác nhận).
1. Student thấy ngay số câu đúng, band và kết quả đúng/sai từng câu kèm đáp án đúng (không cần chờ hết deadline bài giao).

**Luồng chính – Bài Writing**

1. Sau khi Teacher công bố (UC-07), Student mở bài và thấy điểm 4 tiêu chí, nhận xét từng tiêu chí và band tổng.

**Quy tắc chấm tự động Reading**

- Multiple Choice và TFNG/YNNG: đúng khi trùng đáp án.
- Điền từ: đúng khi trùng một trong các cách điền được chấp nhận, không phân biệt hoa thường. Đề xuất thêm: bỏ khoảng trắng thừa hai đầu, và tính sai nếu vượt giới hạn số từ.
- Câu bỏ trống tính sai.

**Luồng thay thế và ngoại lệ**

- **R1a. Bài Reading đang làm (`in_progress`) hoặc truy cập bởi học sinh khác:** Server từ chối truy cập review và tuyệt đối không gửi đáp án trong dữ liệu đề thi (NFR-SEC-02, FR-AUTH-03). *(Ghi chú: quy tắc cũ `3a` khóa đáp án Reading trước deadline + 30 giây đã được thay thế bởi `CR-11` / `D-18`; Listening vẫn giữ khóa sau deadline + 30 giây theo `BR-GRD-08`.)*
- **W1a. Bài Writing chưa công bố hoặc còn là nháp:** hiện trạng thái Đã nộp, không có điểm.

**Tiêu chí nghiệm thu**

Scenario: Xem đáp án Reading ngay sau nộp và bảo vệ khi đang làm bài (CR-11)
  Given bài Reading Test 3 có deadline 22:00 và Student D đang làm bài lúc 20:00
  When kiểm tra dữ liệu trả về lúc 20:00 (khi Attempt còn `in_progress`)
  Then dữ liệu đề từ server không chứa đáp án đúng và yêu cầu mở review bị từ chối
  When Student D nộp bài lúc 20:15 và mở trang kết quả lúc 20:16 (trước deadline)
  Then Student D thấy ngay số câu đúng, band và từng câu đúng/sai kèm đáp án đúng
  And một Student khác gọi API xem review bài của Student D vẫn bị từ chối

*(Deprecated bởi CR-11: kịch bản cũ "Đáp án chỉ hiện sau deadline" cho Reading lúc 21:00 chỉ thấy điểm và 22:05 mới thấy đáp án.)*

**Mở rộng Sprint 3 (mới)**

- **Listening (FR-GRD-08, 09):** Student thấy số câu đúng và band ngay khi nộp. Sau deadline + 30 giây, Student xem đáp án, transcript và nghe lại audio.
- **Speaking (FR-GRD-11):** sau khi Teacher công bố, Student thấy 4 điểm, nhận xét, band và nghe lại bản ghi của mình.
- **Câu Multiple Choice (FR-GRD-06):** câu trả lời và đáp án hiện bằng nhãn A, B, C kèm nội dung lựa chọn.
- **Mở rộng (SHOULD, FR-GRD-14):** màn xem lại hiện passage hoặc transcript, câu hỏi và lời giải thích.

**History**

- v1 (2026-11-28, Team): Khởi tạo `UC-08` cho baseline MVP — Reading khóa đáp án trước `deadline + 30s`; Writing hiện điểm sau khi Teacher công bố.
- v2 (2026-12-27, PO Vũ): `CR-10` — bổ sung luồng mở rộng Listening (`FR-GRD-08, 09`), Speaking (`FR-GRD-11`), nhãn lựa chọn MCQ (`FR-GRD-06`) và giải thích (`FR-GRD-14`, SHOULD).
- v3 (2026-12-30, PO Vũ): `CR-11` / `D-18` — cập nhật luồng Reading mở đáp án từng câu ngay sau khi nộp và chấm (`submitted` + `graded`), thay thế ngoại lệ cũ `3a` bằng `R1a` (chặn khi `in_progress` và người ngoài); Listening giữ nguyên sau `deadline + 30s`.

## **11. Ma trận truy vết**

8 use case phủ 51/53 FR MUST; 2 FR MUST và 5 FR SHOULD chưa thuộc use case nào (xem dưới bảng).

| Use case | FR MUST | FR SHOULD | NFR chính | Bước demo |
| --- | --- | --- | --- | --- |
| UC-01 Đăng ký / đăng nhập | AUTH-01, 02, 03 | AUTH-04 | SEC-01 | – |
| UC-02 Quản lý lớp và buổi học | CLS-01, 02, 04, 05 | CLS-07 | – | – |
| UC-03 Tham gia lớp bằng mã | CLS-03, 06 | – | – | – |
| UC-04 Soạn đề | EXM-01..05, 07..11 | EXM-06, 12, 13, 14 | SEC-05, 06 | 1 |
| UC-05 Giao bài | ASG-01, 02, 04, 05 | – | – | 2, 6 |
| UC-06 Làm bài thi | TAKE-01..16 | – | REL-01..05, TIME-01..03, SEC-02, 05, 06, USA-01, 03, PERF-03, 05 | 3 |
| UC-07 Chấm Writing và Speaking | GRD-02..05, 10..13 | GRD-07 | PERF-02, SEC-04, 05 | 5 |
| UC-08 Xem kết quả | GRD-01, 06, 08, 09 | GRD-14 | SEC-02, 05 | 4 |

Bước demo theo SRS mục 7.3; bước 7 (mở GitHub) không thuộc use case nào.

**Yêu cầu chưa thuộc use case nào trong SRS mục 5.1**

| Yêu cầu | Ưu tiên | Xử lý trong tài liệu này | Đề xuất |
| --- | --- | --- | --- |
| FR-ASG-03 Danh sách bài được giao và trạng thái | MUST | Đã mô tả trong UC-05 | Thêm vào cột "Yêu cầu liên quan" của UC-05 trong SRS |
| FR-DSH-01 Trang chủ Student | MUST | Chưa có | Thêm UC-09 "Xem trang chủ và thống kê" |
| FR-DSH-02, 03, 04 Dashboard lớp, biểu đồ, xuất CSV | SHOULD | Chưa có | Gộp vào UC-09 |
| FR-NTF-01, 02 Thông báo, nhắc hạn | SHOULD | Chưa có | Ghi là luồng mở rộng của UC-05 và UC-07 |

Bước 6 của demo (dashboard lớp) dùng FR-DSH-02, nên UC-09 cần có trước buổi bảo vệ nếu nhóm giữ bước này.

## **History**

| Version | Date | Author | Summary |
| --- | --- | --- | --- |
| 1.0 | 2026-11-28 | Team | Khởi tạo đặc tả `UC-01`–`UC-08` cho baseline MVP; `UC-08` khóa đáp án Reading trước `deadline + 30s`. |
| 1.1 | 2026-12-27 | PO (Vũ) | Áp dụng `CR-10` (Sprint 3 mới): bổ sung luồng mở rộng Listening, Speaking và Writing hai task cho `UC-04`–`UC-08`. |
| 1.2 | 2026-12-30 | PO (Vũ) | Áp dụng `CR-11` / `D-18` cho `UC-08`: mở đáp án từng câu Reading ngay sau khi nộp và chấm (`submitted` + `graded`), giữ chặn khi `in_progress` và kiểm tra chủ bài; Listening giữ nguyên sau `deadline + 30s`. |
| 1.3 | 2026-12-31 | PO (Vũ) | Áp dụng `CR-12` / `D-19` cho `UC-01`: Guest vào từ trang giới thiệu, form đăng ký và đăng nhập mở ngay trên trang; thêm luồng `A1a`–`A1c` và `FR-AUTH-04`. Cập nhật mô tả tác nhân Guest. |
