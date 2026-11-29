Business Rules – Nền tảng luyện thi IELTS

# **1. Giới thiệu & Nguồn căn cứ**

### **1.1 Mục đích tài liệu**

Tài liệu này tổng hợp, chuẩn hóa và đánh mã toàn bộ các **Quy tắc nghiệp vụ (Business Rules – BR)** của nền tảng luyện thi IELTS giai đoạn MVP, làm căn cứ thống nhất cho thiết kế dữ liệu, phát triển Backend/Frontend, viết Unit/Integration/E2E test và nghiệm thu sản phẩm.

### **1.2 Tài liệu tham chiếu**

Tài liệu được tổng hợp từ 8 tài liệu hiện có trong thư mục dự án:

**1.** SRS – Nền tảng luyện thi IELTS (MVP).docx (bản baseline ngày 19/11/2026)

**2.** Functional Requirements Document – Nền tảng luyện thi IELTS (MVP).docx (FRD)

**3.** Use Case Specification – Nền tảng luyện thi IELTS (MVP).docx (UC Spec)

**4.** Product Description – Nền tảng luyện thi IELTS ·.docx

**5.** Kế hoạch dự án – Nền tảng luyện thi IELTS (MVP).docx

**6.** IELTS\_3\_Sprint\_Agile\_Plan\_VN.xlsx

**7.** Claude outputs/README.md

**8.** Idea /Edtech SAT & IELTS .pdf *(tài liệu ý tưởng ban đầu trước khi cắt phạm vi MVP theo CR-01..CR-04)*

### **1.3 Quy ước ký hiệu trong tài liệu**

- **`\[MUST\]`**: Quy tắc bắt buộc cho phiên bản MVP.
- **`\[SHOULD\]`**: Quy tắc thuộc nhóm tính năng mở rộng (chỉ triển khai khi mọi MUST của module liên quan đã đạt Definition of Done và Sprint 1 đạt ≥ 100% kế hoạch).
- **`\[Đề xuất\]`**: Quy tắc được đề xuất trong FRD / Use Case Specification nhưng chưa được chốt chính thức trong SRS; cần nhóm xác nhận trước khi khóa test.
- **`\[XUNG ĐỘT\]`**: Quy tắc có sự khác biệt giữa các tài liệu nguồn (được ghi chú rõ ở từng mục và tổng hợp tại Mục 10).

### **1.4 Giới hạn môi trường & Ngôn ngữ**

- **Ngôn ngữ:** Giao diện hệ thống dùng tiếng Việt; nội dung đề thi dùng tiếng Anh.
- **Nền tảng sử dụng:** Ứng dụng web; trình duyệt hỗ trợ chính thức là Chrome, Edge, Firefox bản mới nhất (Safari ở mức *best effort*).
- **Phòng thi:** Chỉ hỗ trợ máy tính với độ phân giải màn hình tối thiểu 1280 × 720.
- **Mô hình triển khai:** Single-tenant (một trung tâm) trong giai đoạn MVP, nhưng cấu trúc dữ liệu phải thiết kế sẵn khả năng mở rộng lên multi-tenant sau này.

## **2. Quy tắc Tài khoản, Xác thực & Phân quyền (BR-AUTH)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-AUTH-01** | **Đăng ký tài khoản:** Người dùng (Guest) đăng ký bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò Teacher hoặc Student. Mỗi email là duy nhất trong toàn hệ thống. | FR-AUTH-01, UC-01 |
| **BR-AUTH-02** | **Luồng sau khi đăng ký hợp lệ:** Đăng ký thành công thì hệ thống tạo tài khoản, tự động đăng nhập luôn cho người dùng và chuyển tới trang chủ tương ứng với vai trò. | UC-01, FRD 2.3 |
| **BR-AUTH-03** | **Xử lý lỗi đăng ký:** Nếu email đã tồn tại hoặc mật khẩu dưới 8 ký tự, hệ thống từ chối tạo tài khoản, hiển thị lỗi ngay tại ô nhập tương ứng và giữ lại giá trị các ô đã nhập (trừ mật khẩu). | UC-01, FRD 2.3 |
| **BR-AUTH-04** | **Bảo mật mật khẩu:** Mật khẩu tuyệt đối không được lưu hoặc ghi log dưới dạng đọc được (plaintext); chỉ được lưu dưới dạng băm một chiều có salt. | NFR-SEC-01 |
| **BR-AUTH-05** | **Phiên đăng nhập & Đăng xuất:** Phiên đăng nhập có thời hạn tối đa 24 giờ. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi. Khi người dùng bấm Đăng xuất hoặc phiên hết hạn, phiên lập tức kết thúc và mọi truy cập vào các trang/API yêu cầu đăng nhập đều bị từ chối, chuyển về trang Đăng nhập. | FR-AUTH-02, NFR-SEC-01, UC-01 |
| **BR-AUTH-06** | **Thông báo lỗi đăng nhập:** Khi nhập sai email hoặc mật khẩu, hệ thống từ chối tạo phiên và hiển thị một thông báo lỗi chung (không chỉ rõ sai email hay sai mật khẩu để tránh dò tài khoản). | UC-01, FRD 2.3 |
| **BR-AUTH-07** | **Kiểm tra phân quyền & quyền sở hữu ở Server:** Mọi yêu cầu truy cập dữ liệu hoặc thực thi nghiệp vụ đều phải được kiểm tra vai trò và quyền sở hữu tại backend/server (không chỉ ẩn nút trên giao diện). Nếu Student gọi API của Teacher hoặc truy cập dữ liệu của lớp không tham gia, server phải trả lỗi từ chối quyền và không trả dữ liệu. | FR-AUTH-03, UC-01 |
| **BR-AUTH-08** | **Vai trò hệ thống ngoài (Dịch vụ AI):** Dịch vụ AI chỉ cung cấp dữ liệu gợi ý chấm Writing; tuyệt đối không có quyền tự ghi điểm chính thức hay tự công bố kết quả. | FRD 2.1, FR-GRD-07 |

### **Ma trận quyền hạn theo đối tượng dữ liệu**

| **Đối tượng / Nghiệp vụ** | **Guest** | **Teacher** | **Student** |
| --- | --- | --- | --- |
| Trang Đăng ký / Đăng nhập | Được truy cập | – | – |
| Tạo, sửa, lưu trữ lớp; tạo buổi học | Không | Chỉ lớp mình sở hữu | Không |
| Xem danh sách học sinh, xóa học sinh khỏi lớp | Không | Chỉ lớp mình sở hữu | Không |
| Tham gia lớp bằng mã, xem lịch buổi học | Không | Không | Lớp mình đã ghi danh |
| Soạn, lưu nháp, xuất bản đề thi | Không | Chỉ đề mình tạo | Không |
| Giao bài, xem danh sách nộp bài | Không | Chỉ lớp mình sở hữu | Không |
| Làm bài thi | Không | Không | Bài giao cho lớp mình đã ghi danh |
| Chấm Writing, công bố điểm | Không | Chỉ bài thuộc lớp mình sở hữu | Không |
| Xem điểm, nhận xét, đáp án | Không | Học sinh trong lớp mình sở hữu | Chỉ bài làm của chính mình (theo quy tắc công bố/deadline) |
| Dashboard lớp, xuất bảng điểm CSV | Không | Chỉ lớp mình sở hữu | Không |
| Biểu đồ tiến bộ cá nhân | Không | Học sinh trong lớp mình sở hữu | Chỉ của chính mình |

## **3. Quy tắc Quản lý Lớp học & Buổi học (BR-CLS)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-CLS-01** | **Thông tin & Sở hữu lớp học:** Một Teacher có thể sở hữu nhiều lớp (Class). Mỗi lớp gồm tên lớp, mô tả và band mục tiêu. Teacher được chỉnh sửa các thông tin này bất kỳ lúc nào. | FR-CLS-01, SRS mục 6, UC-02 |
| **BR-CLS-02** | **Lưu trữ thay cho xóa lớp:** Khi ngừng vận hành một lớp, Teacher thực hiện **Lưu trữ (Archive)** thay vì xóa cứng. Dữ liệu bài làm của học sinh phải được bảo toàn. *Lớp đã lưu trữ ẩn khỏi danh sách lớp đang học của Student, mã tham gia hết hiệu lực, không nhận bài giao hay buổi học mới; Student vẫn xem lại được bài và kết quả cũ của mình (chỉ đọc). Không cho lưu trữ khi lớp còn Attempt chưa đóng hoặc bài được giao chưa qua deadline.* | FR-CLS-01, UC-02 |
| **BR-CLS-03** | **Mã tham gia lớp 6 ký tự:** Mỗi lớp có một mã tham gia gồm **6 ký tự** duy nhất. Teacher có thể tạo lại mã mới bất kỳ lúc nào; khi tạo lại, mã cũ lập tức mất hiệu lực để tham gia lớp, nhưng **không ảnh hưởng** đến các học sinh đã ở trong lớp. | FR-CLS-02, UC-02 |
| **BR-CLS-04** | **Quy trình Student tham gia lớp:** Student có thể tham gia nhiều lớp (quan hệ N–N thông qua bản ghi Enrollment). Khi nhập mã 6 ký tự, hệ thống hiển thị tên lớp và tên giáo viên để Student xác nhận trước khi ghi danh. | FR-CLS-03, UC-03 |
| **BR-CLS-05** | **Ngoại lệ khi nhập mã lớp:** Nếu mã không tồn tại hoặc đã bị thay thế, hệ thống báo "Mã lớp không hợp lệ" và không tạo Enrollment. Nếu Student đã ở trong lớp đó, hệ thống thông báo đã tham gia và mở trang lớp, tuyệt đối không tạo bản ghi ghi danh thứ hai. | UC-03, FRD 3.1 |
| **BR-CLS-06** | **Xóa học sinh khỏi lớp:** Teacher phải xác nhận trước khi xóa một Student khỏi lớp. Hệ thống không cho xóa khi Student còn Attempt chưa đóng trong lớp. Sau khi xóa, Student đó không còn nhìn thấy lớp, các bài được giao, kết quả và lịch buổi học của lớp đó (biểu đồ tiến bộ cũng không còn gồm bài của lớp này); Teacher vẫn giữ điểm và bài đã nộp của Student trong danh sách nộp bài và thống kê. Student tham gia lại bằng mã hợp lệ thì ghi danh cũ được kích hoạt lại. | FR-CLS-04, UC-02 |
| **BR-CLS-07** | **Lịch buổi học & Link phòng họp:** Buổi học (ClassSession) thuộc một lớp, gồm ngày, giờ bắt đầu, giờ kết thúc và link Google Meet/Zoom do Teacher dán thủ công (hệ thống không tích hợp API với Meet/Zoom). Giờ kết thúc bắt buộc phải sau giờ bắt đầu và link phải là URL hợp lệ; nếu sai, không lưu buổi học và báo lỗi tại ô tương ứng. | FR-CLS-05, UC-02 |
| **BR-CLS-08** | **Xem lịch học:** Student xem được lịch các buổi học sắp tới của tất cả các lớp mình đang tham gia và bấm trực tiếp vào link phòng học. | FR-CLS-06, UC-03 |
| **BR-CLS-09** | **Nhận xét sau buổi học:** Chỉ sau khi buổi học kết thúc, Teacher mới viết được nhận xét riêng (SessionNote) cho từng học sinh trong lớp. Nhận xét này mang tính riêng tư: chỉ học sinh được nhận xét (và Teacher tạo nhận xét) mới xem được. | FR-CLS-07, UC-02 |

## **4. Quy tắc Soạn đề & Quản lý Đề thi (BR-EXM)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-EXM-01** | **Cấu trúc đề Reading:** Một đề Reading gồm **1 đến 3 passage**. Mỗi passage có tiêu đề và nội dung do Teacher dán vào (hệ thống phải giữ nguyên định dạng xuống dòng và chia đoạn). Mỗi passage chứa các nhóm câu hỏi (QuestionGroup), mỗi nhóm có một đoạn hướng dẫn chung. | FR-EXM-01, UC-04 |
| **BR-EXM-02** | **Đánh số câu liên tục:** Khi đề chưa được giao, Teacher có thể thêm, xóa, đổi thứ tự câu hỏi và nhóm câu. Hệ thống tự động đánh lại số thứ tự câu hỏi liên tục từ đầu đến cuối toàn đề thi. | FR-EXM-05, UC-04 |
| **BR-EXM-03** | **Kế thừa dạng câu & Chuyển đổi dạng câu:** Khi thêm câu hỏi mới, hệ thống mặc định chọn dạng câu giống câu liền trước. Nếu Teacher đổi dạng câu của một câu hỏi đã nhập dữ liệu, hệ thống bắt buộc **hỏi xác nhận** vì các trường dữ liệu không tương thích với dạng mới sẽ bị xóa. | FR-EXM-02, UC-04 |
| **BR-EXM-04** | **Ràng buộc theo Dạng câu hỏi Reading:**
• **Multiple Choice:** Gồm đề câu hỏi và **2–6 lựa chọn** (A, B, C…); chỉ định đúng **1 lựa chọn đúng**.
• **True/False/Not Given:** Gồm nhận định, lựa chọn biến thể (TFNG hoặc YNNG), chỉ định **1 trong 3 giá trị** đáp án.
• **Điền từ:** Gồm câu có chỗ trống đánh dấu \_\_\_, giới hạn số từ, và **danh sách các đáp án được chấp nhận** (so khớp không phân biệt hoa/thường).
• **Matching Headings (`\[SHOULD\]`):** Việc bổ sung dạng câu mới không được làm thay đổi cấu trúc/hành vi của các dạng câu đã có. | FR-EXM-02, FR-EXM-06, SRS mục 6, UC-04 |
| **BR-EXM-05** | **Cấu trúc đề Writing Task 2:** Gồm tiêu đề, đề bài và số từ tối thiểu (giá trị mặc định là **250 từ**). | FR-EXM-03, UC-04 |
| **BR-EXM-06** | **Trạng thái Nháp & Điều kiện Xuất bản:** Đề thi có 2 trạng thái: Nháp và Đã xuất bản.
• Teacher được lưu Nháp ở bất kỳ thời điểm nào, kể cả khi chưa nhập đủ nội dung hoặc đáp án.
• Đề Reading chỉ được chuyển sang Đã xuất bản khi **mọi câu hỏi** có đủ trường bắt buộc và có đáp án.
• Đề Writing chỉ được Đã xuất bản khi đề bài không rỗng.
• Nếu vi phạm điều kiện xuất bản: từ chối xuất bản, giữ nguyên trạng thái Nháp, đánh dấu cảnh báo tất cả các câu/mục lỗi và tự động cuộn màn hình tới lỗi đầu tiên. | FR-EXM-04, UC-04 |
| **BR-EXM-07** | **Khóa đề đã giao:** Khi một đề thi đã được giao cho lớp (đã có Assignment), Teacher không được phép sửa nội dung (passage, nhóm câu, câu hỏi, thứ tự câu, đề bài, số từ tối thiểu) và đáp án của đề đó nữa để bảo toàn tính chính xác của điểm số và câu trả lời đối với các bài đã nộp; chỉ tiêu đề còn sửa được. Muốn đổi nội dung thì tạo đề mới. | FR-EXM-04, UC-04, UC-05 |

## **5. Quy tắc Giao bài & Thời hạn (BR-ASG)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-ASG-01** | **Điều kiện giao bài:** Chỉ những đề ở trạng thái Đã xuất bản mới được giao cho lớp (Assignment). Nếu đề đang ở trạng thái Nháp, hệ thống chặn thao tác giao và nhắc Teacher xuất bản đề trước. Đề Reading chưa có bảng quy đổi band cho đúng số câu của đề cũng bị chặn giao (BR-GRD-01). Teacher chỉ được giao bài cho lớp do mình sở hữu. | FR-ASG-01, UC-05 |
| **BR-ASG-02** | **Ràng buộc thời gian của Assignment:** Khi giao bài, Teacher phải thiết lập thời điểm mở, deadline và thời lượng làm bài (phút). Trong đó: deadline bắt buộc phải sau thời điểm mở, và thời lượng phải là một số phút nguyên dương (> 0). Nếu không hợp lệ, không tạo Assignment và báo lỗi tại ô tương ứng. | FR-ASG-01, UC-05, FRD 3.2 |
| **BR-ASG-03** | **Giới hạn lượt làm bài:** Mỗi học sinh chỉ được thực hiện tối đa **1 Attempt** (1 lượt làm bài) cho mỗi Assignment. | SRS mục 2.5 & 6, UC-05 |
| **BR-ASG-04** | **Kiểm soát cổng mở/đóng bài:** Ngoài khoảng thời gian \[thời điểm mở, deadline\] (tính theo giờ server), hệ thống khóa nút Bắt đầu và từ chối tạo Attempt. Cổng vào làm bài tự động đóng khi qua deadline. | FR-ASG-02, UC-05, UC-06 |
| **BR-ASG-05** | **Công thức tính thời điểm kết thúc lượt làm (`end\_at`):** Thời điểm kết thúc một Attempt được xác định là **mốc sớm hơn** giữa (thời điểm bắt đầu + thời lượng) và deadline:
end\_at = min(start\_at + duration, deadline)
*(Ví dụ: thời lượng 60 phút, deadline 22:00, học sinh bắt đầu lúc 21:30 thì chỉ có tối đa 30 phút làm bài).* | FR-TAKE-01, UC-05, UC-06 |
| **BR-ASG-06** | **Trạng thái bài được giao hiển thị cho Student:**
• Chưa mở: Trước thời điểm mở.
• Đang mở: Trong khoảng \[thời điểm mở, deadline\] và chưa nộp.
• Đã nộp: Đã nộp bài nhưng chưa có điểm công bố (áp dụng cho bài Writing chờ chấm).
• Đã chấm: Bài Reading đã tự chấm ngay khi nộp, hoặc bài Writing đã được Teacher công bố điểm.
• Quá hạn: Đã qua deadline mà Student chưa bắt đầu làm bài. | FR-ASG-03, UC-05 |
| **BR-ASG-07** | **Học sinh tham gia lớp muộn:** Học sinh ghi danh vào lớp sau thời điểm Assignment được tạo vẫn nhìn thấy bài được giao đó và được phép làm bài nếu thời điểm hiện tại vẫn nằm trong khoảng \[thời điểm mở, deadline\]. | UC-05, FRD 3.2 |
| **BR-ASG-08** | **Theo dõi danh sách nộp bài:** Với từng Assignment, Teacher xem được danh sách học sinh trong lớp kèm trạng thái: ai đã nộp, thời điểm nộp, điểm số và ai chưa nộp. | FR-ASG-04, UC-05 |

## **6. Quy tắc Phòng thi, Thời gian & Toàn vẹn Dữ liệu (BR-TAKE)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-TAKE-01** | **Giao diện & Công cụ phòng thi:** Phòng thi tuân thủ bố cục IELTS on Computer:
• Thanh trên cùng hiển thị tên thí sinh và đồng hồ đếm ngược (đổi màu cảnh báo khi còn **≤ 5 phút**).
• **Reading:** Chia đôi màn hình (passage bên trái, câu hỏi bên phải), cho phép kéo thanh chia, hai bên cuộn độc lập; thanh điều hướng câu ở chân trang hiển thị 3 trạng thái (đã trả lời, chưa trả lời, đánh dấu xem lại) và bấm nhảy câu trực tiếp.
• **Writing Task 2:** Đề bài bên trái, ô soạn thảo bên phải kèm bộ đếm từ cập nhật theo thời gian thực. | FR-TAKE-02..05, FR-TAKE-10, NFR-USA-01 |
| **BR-TAKE-02** | **Tính toàn vẹn thời gian (Server Authority):** Mọi mốc start\_at, end\_at và đồng hồ đếm ngược đều do **giờ hệ thống (server)** quyết định; client chỉ hiển thị. Việc học sinh thay đổi đồng hồ trên thiết bị cá nhân tuyệt đối không làm thay đổi thời gian còn lại hay kéo dài end\_at. Client không gửi thời gian lên server; thời điểm cập nhật của mỗi câu trả lời do server suy ra từ mốc giờ server cộng đồng hồ đơn điệu của trình duyệt, không dùng giờ máy. | NFR-TIME-01, UC-06 |
| **BR-TAKE-03** | **Tự lưu & Làm bài khi mất mạng:**
• Mọi thay đổi câu trả lời phải được lưu cục bộ trên thiết bị trong vòng **≤ 1 giây** và đồng bộ lên server chậm nhất **≤ 10 giây** sau thay đổi.
• Khi mất mạng giữa lúc thi, Student vẫn tiếp tục làm bài, dữ liệu được lưu cục bộ và giao diện hiển thị thanh thông báo "Đang offline – bài vẫn được lưu trên máy". Khi có mạng trở lại, hệ thống tự động đồng bộ các thay đổi lên server. Câu trả lời làm khi offline chỉ được tính nếu đồng bộ lên server trước end\_at + 30 giây; khi đang offline và còn dưới 5 phút, thanh thông báo đổi thành cảnh báo cần kết nối lại trước khi hết giờ. | FR-TAKE-06, NFR-REL-01, NFR-REL-02 |
| **BR-TAKE-04** | **Xử lý khi tải lại trang hoặc mở máy khác trong lúc Attempt còn hạn: Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server. Khi tải lại trang hoặc đăng nhập trên máy khác trong lúc Attempt còn hạn, hệ thống vào lại đúng Attempt đang mở, khôi phục toàn bộ câu trả lời (nếu bản lưu trên thiết bị và bản trên server khác nhau thì giữ, cho từng câu, bản được cập nhật sau cùng theo NFR-REL-03; thời điểm cập nhật tính theo giờ server như BR-TAKE-02, không theo giờ máy) và giữ nguyên thời gian còn lại theo giờ server (độ lệch đồng hồ ≤ 2 giây, không đặt lại về đủ thời lượng).** | FR-TAKE-07, NFR-REL-03, UC-06 |
| **BR-TAKE-05** | **Nộp bài chủ động:** Khi Student bấm Nộp bài, hệ thống hiển thị hộp thoại xác nhận:
• **Reading:** Nêu rõ số câu chưa trả lời.
• **Writing `\[Đề xuất\]`:** Vẫn cho phép nộp dù chưa đạt số từ tối thiểu, nhưng hộp thoại xác nhận phải hiển thị rõ số từ hiện tại so với số từ tối thiểu. | FR-TAKE-08, UC-06, FRD 5.3 |
| **BR-TAKE-06** | **Hết giờ, Thời gian ân hạn 30 giây & Tự đóng Attempt:**
• Khi đến end\_at, nếu thiết bị đang trực tuyến, bài làm được tự động nộp.
• Server chấp nhận gói nộp bài đến trễ tối đa **30 giây** sau end\_at để bù độ trễ mạng, nhưng chỉ ghi nhận các câu trả lời có thời điểm cập nhật (theo giờ server, BR-TAKE-02) trước **`end\_at`** (mọi sửa đổi sau end\_at bị từ chối).
• Sau mốc end\_at + 30 giây, nếu thiết bị vẫn mất kết nối hoặc đã đóng trình duyệt, server tự động đóng Attempt và chấm điểm dựa trên bản lưu đồng bộ cuối cùng có thời điểm cập nhật trước end\_at. | FR-TAKE-09, NFR-TIME-02, UC-06 |
| **BR-TAKE-07** | **Chống lộ đáp án trong đề thi:** Dữ liệu đề thi gửi về trình duyệt của Student trong suốt quá trình làm bài tuyệt đối không được chứa đáp án đúng. | NFR-SEC-02, UC-06 |

## **7. Quy tắc Chấm bài, Làm tròn Band & Công bố Kết quả (BR-GRD)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-GRD-01** | **Chấm tự động Reading:** Bài Reading được hệ thống tự động chấm ngay tại thời điểm nộp (Đã nộp → Đã chấm):
• **Multiple Choice & TFNG/YNNG:** Đúng khi trùng khớp đáp án đúng.
• **Điền từ:** Đúng khi khớp với một trong các đáp án được chấp nhận (không phân biệt chữ hoa/chữ thường). \[Đề xuất\] Bỏ khoảng trắng thừa hai đầu trước khi so khớp, và tính sai nếu vượt quá giới hạn số từ.
• Câu bỏ trống luôn tính sai.
• Tổng số câu đúng được quy đổi sang band điểm IELTS theo bảng quy đổi cấu hình ứng với số câu của đề: đề 40 câu dùng bảng Academic, đề có số câu khác dùng bảng riêng đã được nhóm xác nhận; không quy đổi tuyến tính về thang 40. | FR-GRD-01, SRS mục 2.5, UC-08 |
| **BR-GRD-02** | **Kiểm soát hiển thị đáp án Reading theo Deadline:**
• **Trước deadline + 30 giây ân hạn:** Student chỉ xem được số câu đúng và band điểm; server **tuyệt đối không gửi đáp án đúng** trong dữ liệu trả về để tránh lộ đáp án cho học sinh khác chưa thi.
• **Sau deadline + 30 giây ân hạn:** Student mở lại bài và xem được kết quả đúng/sai từng câu kèm đáp án đúng. | FR-GRD-06, NFR-SEC-02, UC-08 |
| **BR-GRD-03** | **Chấm Writing theo Rubric 4 tiêu chí:** Teacher chấm trên màn hình chia đôi (bài làm kèm số từ bên trái, form chấm bên phải). Form chấm gồm 4 tiêu chí: TR (Task Response), CC (Coherence & Cohesion), LR (Lexical Resource), GRA (Grammatical Range & Accuracy). Mỗi tiêu chí nhận điểm từ **0 đến 9 theo bước 0,5** và kèm một ô nhận xét riêng. Bản chấm phải lưu thông tin người chấm. | FR-GRD-02, FR-GRD-03, SRS mục 6, UC-07 |
| **BR-GRD-04** | **Quy tắc làm tròn Band tổng Writing:** Band tổng bằng trung bình cộng 4 tiêu chí, làm tròn về nửa band gần nhất theo quy tắc: phần lẻ .25 làm tròn lên .5, phần lẻ .75 làm tròn lên số nguyên kế tiếp.
*Ví dụ chuẩn kiểm thử:* (6.5+6+6+6)/4 = 6.125 → 6.0; (6.5+6.5+6+6)/4 = 6.25 → 6.5; (7+6.5+6.5+6.5)/4 = 6.625 → 6.5; (7+7+6.5+6.5)/4 = 6.75 → 7.0. *(Xem Mục 10 về đối chiếu quy chuẩn IDP/BC).* | FR-GRD-04, UC-07 |
| **BR-GRD-05** | **Lưu nháp & Công bố điểm Writing:**
• **Lưu nháp:** Teacher lưu kết quả chấm để tiếp tục sau; Student chưa thấy điểm hay nhận xét, trạng thái bài vẫn hiển thị Đã nộp.
• **Công bố:** \[Đề xuất\] Không cho phép công bố nếu còn bất kỳ tiêu chí nào trong 4 tiêu chí chưa có điểm (đánh dấu cảnh báo tiêu chí thiếu). Sau khi Teacher bấm Công bố, Student xem được điểm 4 tiêu chí, nhận xét từng tiêu chí và band tổng. | FR-GRD-05, UC-07, FRD 6.3 |
| **BR-GRD-06** | **Gợi ý chấm Writing bằng AI:**
• Khi Teacher bấm "Gợi ý AI", hệ thống phải xác nhận tiếp nhận trong **≤ 300 ms** và xử lý ngầm, không chặn thao tác chấm tay của Teacher.
• Kết quả AI trả về phải được kiểm tra hợp lệ về định dạng và miền giá trị (band 0–9, bước 0,5); nếu sai định dạng, hệ thống tự thử lại **tối đa 2 lần** rồi mới báo lỗi.
• Nếu quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại) hoặc dịch vụ AI lỗi/tắt, hệ thống báo thất bại kèm nút Thử lại; toàn bộ điểm Teacher đã nhập tay phải được giữ nguyên.
• Teacher có toàn quyền chấp nhận hoặc chỉnh sửa từng điểm gợi ý; AI không bao giờ tự công bố điểm. Mọi tính năng MUST phải hoạt động bình thường khi dịch vụ AI tắt. | FR-GRD-07, NFR-PERF-02, NFR-SEC-04, UC-07 |

## **8. Quy tắc Thống kê & Thông báo (BR-DSH, BR-NTF)**

| **Mã BR** | **Quy tắc nghiệp vụ** | **Nguồn tham chiếu** |
| --- | --- | --- |
| **BR-DSH-01** | **Trang chủ Student:** Hiển thị danh sách bài tập sắp đến hạn và các buổi học sắp tới thuộc các lớp Student đang tham gia. | FR-DSH-01, FRD 7.1 |
| **BR-DSH-02** | **Dashboard lớp & Xuất CSV cho Teacher:** Dashboard lớp hiển thị tỷ lệ nộp bài và band trung bình của từng Assignment; xuất bảng điểm cả lớp ra file CSV. Chỉ Teacher sở hữu lớp được truy cập. | FR-DSH-02, FR-DSH-04 |
| **BR-DSH-03** | **Biểu đồ tiến bộ cá nhân:** Biểu đồ đường thể hiện band Reading và Writing theo thời gian của một học sinh; chỉ Teacher sở hữu lớp và chính học sinh đó được xem. | FR-DSH-03 |
| **BR-DSH-04** | **Hiệu năng thống kê:** Các màn hình thống kê và dashboard phải tải và hiển thị dữ liệu trong **< 1 giây** trên tập dữ liệu mẫu 50 học sinh × 20 bài được giao. | NFR-PERF-04 |
| **BR-NTF-01** | **Thông báo trong ứng dụng:** Hiển thị thông báo trên biểu tượng chuông trong ứng dụng khi: (1) có Assignment mới được giao cho lớp, (2) bài Writing đã được Teacher công bố điểm, hoặc (3) nhắc hạn khi Assignment còn **dưới 24 giờ** đến deadline mà Student chưa nộp. Không gửi thông báo qua Email hay Zalo trong MVP. | FR-NTF-01, FR-NTF-02, SRS 7.2 |

## **9. Quy tắc Bảo mật, Hiệu năng & Vận hành Hệ thống (BR-OPS)**

**1. Hiệu năng thao tác cốt lõi (`NFR-PERF-01 \[MUST\]`):** Các thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) phải đạt thời gian phản hồi **p95 < 500 ms** với tải mẫu 50 học sinh × 20 bài được giao.

**2. Bảo mật thông tin bí mật (`NFR-SEC-03 \[MUST\]`):** Khóa API dịch vụ AI, thông tin kết nối cơ sở dữ liệu và khóa ký phiên đăng nhập không được xuất hiện trong mã nguồn hay kho lưu trữ (kiểm soát bằng biến môi trường và quét bí mật tự động trên mọi Pull Request).

**3. Khởi tạo dữ liệu demo (`NFR-DEP-01 \[MUST\]`):** Hệ thống phải có script tạo dữ liệu mẫu tối thiểu gồm: **1 giáo viên, 2 lớp, 15 học sinh và 3 đề thi** để chạy kiểm chứng trên môi trường mới.

**4. Kiểm soát thay đổi & Chống phình phạm vi:** Mọi yêu cầu mới hoặc thay đổi so với baseline SRS phải đi qua issue nhãn change-request, đánh giá tác động trong 24 giờ bởi Product Owner; thêm một việc phải bớt một việc tương đương trong cùng sprint; sau mốc chốt tính năng (18/12/2026) chỉ sửa lỗi, không nhận tính năng mới.

## **10. Tổng hợp Điểm Xung đột, Quy tắc Đề xuất & Câu hỏi Mở cần chốt**

Để tránh sai lệch giữa Backend, Frontend và QA khi viết test, nhóm cần họp chốt chính thức các điểm sau:

### **10.1 Xung đột trực tiếp giữa các tài liệu (đã xử lý ngày 28/11/2026)**

**2. Mốc thời gian dự án (đã thống nhất ngày 28/11/2026):**

    - *SRS (mục 1.1, 2.4):* Đã cập nhật thành 8 tuần, gồm 3 tuần khởi tạo và đặc tả cùng 5 tuần phát triển; chốt tính năng 18/12/2026.
    - *Kế hoạch dự án & Excel Sprint Plan:* Ghi giai đoạn phát triển thực thi là 5 tuần (23/11 – 25/12/2026, chốt tính năng 18/12/2026) sau 3 tuần khởi tạo (Tuần 9–11).

### **10.2 Các quy tắc gắn nhãn \[Đề xuất\] cần xác nhận**

| **STT** | **Nội dung quy tắc đề xuất** | **BR liên quan** |
| --- | --- | --- |
| 1 | Hiển thị thông báo lỗi chung khi sai email/mật khẩu lúc đăng nhập | BR-AUTH-06 |
| 2 | Học sinh vào lớp sau khi giao bài vẫn thấy và làm được bài nếu còn trong \[mở, deadline\] | BR-ASG-07 |
| 3 | Định nghĩa điều kiện 5 trạng thái Assignment (Chưa mở, Đang mở, Đã nộp, Đã chấm, Quá hạn) | BR-ASG-06 |
| 4 | Bài Writing chưa đủ số từ tối thiểu vẫn nộp được (kèm cảnh báo trong hộp thoại xác nhận) | BR-TAKE-05 |
| 5 | Câu Điền từ tự động cắt khoảng trắng thừa hai đầu và tính sai nếu vượt giới hạn số từ | BR-GRD-01 |
| 6 | Chặn công bố điểm Writing nếu còn tiêu chí trong 4 tiêu chí chưa được chấm | BR-GRD-05 |

### **10.3 Các câu hỏi nghiệp vụ còn mở**

**1. Lớp đã Lưu trữ (`FR-CLS-01, 02`):** Đã chốt ngày 28/11/2026, xem BR-CLS-02.

**2. Xóa học sinh khỏi lớp (`FR-CLS-04, ASG-04`):** Đã chốt ngày 28/11/2026, xem BR-CLS-06.

**3. Chỉnh sửa Assignment (`FR-ASG-01, 02`):** Sau khi đã giao bài, Teacher có được phép gia hạn deadline hoặc hủy bài đã giao không?

**4. Sửa điểm Writing sau công bố (`FR-GRD-05`):** Sau khi đã công bố điểm Writing, Teacher có được phép sửa lại điểm không, và hệ thống có cần đánh dấu/thông báo cho Student khi điểm thay đổi không?

**5. Quy tắc làm tròn điểm Writing (`FR-GRD-04`):** Kiểm chứng quy tắc làm tròn .25 → .5 / .75 → +1.0 so với quy chuẩn chính thức của IDP/British Council cho từng kỹ năng đơn lẻ (Writing Task 2) trước khi khóa Unit Test.

**6. Bổ sung Use Case cho các FR chưa được phủ (`UC-09`):** Bổ sung đặc tả cho FR-ASG-03 (trạng thái bài phía Student), FR-DSH-01..04 (Trang chủ & Dashboard/CSV/Biểu đồ) và luồng mở rộng FR-NTF-01..02 vào tài liệu Use Case.
