# **Functional Requirements Document – Nền tảng luyện thi IELTS**

## **1. Giới thiệu**

FRD này đặc tả 66 FR (53 MUST, 13 SHOULD) trong 8 module: 43 FR của baseline MVP (35 MUST, 8 SHOULD) và 23 FR của Sprint 3 (mới) theo CR-10 và CR-12 (18 MUST, 5 SHOULD). Quy tắc nghiệp vụ, luồng ngoại lệ và tiêu chí nghiệm thu lấy từ Use Case Specification; mọi tính năng ngoài tài liệu này là ngoài phạm vi.

### **1.1 Phạm vi**

- Sản phẩm: ứng dụng web giúp giáo viên IELTS quản lý lớp, soạn đề Reading và Writing Task 2, giao bài có deadline, chấm Writing theo rubric (Sprint 3 (mới) thêm Listening, Speaking và Writing Task 1); học sinh làm bài trên giao diện mô phỏng IELTS on Computer.
- Trình duyệt Chrome, Edge, Firefox bản mới nhất; Safari "best effort". Phòng thi chỉ hỗ trợ máy tính, màn hình từ 1280 × 720.
- Giao diện tiếng Việt; nội dung đề thi tiếng Anh.

### **1.2 Quy ước**

- Mã yêu cầu FR-<MODULE>-<số> giữ nguyên theo SRS, dùng để truy vết sang thiết kế, issue GitHub và test case.
- MUST: bắt buộc, nằm trong luồng demo chính; bước demo dùng tính năng SHOULD là tùy chọn (SRS mục 7.3). SHOULD: chỉ làm khi mọi MUST của module đã đạt Definition of Done, trước mốc 18/12/2026.
- Cột Sprint theo Kế hoạch dự án mục 3.2: S1 (23/11 – 04/12), S2 (07/12 – 18/12). SHOULD chỉ được kéo vào S2 khi S1 đạt 100% kế hoạch. Sprint 3 (mới) có mã S3M; lịch nằm trong `sprint-plan.md`.

### **1.3 Thuật ngữ**

| Thuật ngữ | Ý nghĩa |
| --- | --- |
| Assignment (bài được giao) | Một đề giao cho một lớp, có thời điểm mở, deadline và thời lượng làm bài |
| Attempt (lượt làm bài) | Một lượt làm bài của học sinh cho một Assignment |
| Dạng câu | Kiểu câu hỏi (Multiple Choice, TFNG, Điền từ); quyết định form nhập của giáo viên và cách trả lời của học sinh |
| TFNG / YNNG | True / False / Not Given và biến thể Yes / No / Not Given |
| TR, CC, LR, GRA | 4 tiêu chí chấm Writing Task 2: Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy. Task 1 dùng TA (Task Achievement) thay cho TR |
| FC, LR, GRA, P | 4 tiêu chí chấm Speaking: Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation |
| Bản ghi | File âm thanh của một câu trả lời Speaking |
| Dịch vụ AI | Dịch vụ LLM bên ngoài, chỉ cung cấp gợi ý chấm Writing (FR-GRD-07) |

### **1.4 Giả định và tài liệu nguồn**

- Giáo viên có quyền sử dụng nội dung đề mình nhập vào hệ thống.
- Mỗi bài được giao chỉ cho làm 1 lần.
- Bảng quy đổi điểm Reading sang band được lưu dưới dạng cấu hình theo số câu của đề: đề 40 câu dùng bảng Academic phổ biến; đề có số câu khác dùng bảng riêng do nhóm xác nhận, không quy đổi tuyến tính về thang 40. Đề Reading chỉ được giao khi đã có bảng quy đổi cho đúng số câu.
- Dịch vụ AI không khả dụng thì giáo viên chấm tay; mọi chức năng MUST vẫn chạy.

## **2. Vai trò, phân quyền và xác thực (AUTH)**

MVP có 3 vai trò người dùng (Guest, Teacher, Student) và 1 hệ thống ngoài (Dịch vụ AI). Mọi kiểm tra vai trò và quyền sở hữu chạy ở server, không chỉ ẩn nút trên giao diện.

### **2.1 Tác nhân**

| Tác nhân | Loại | Mô tả | Quyền chính |
| --- | --- | --- | --- |
| Guest | Người dùng | Người chưa đăng nhập | Chỉ xem trang giới thiệu và form đăng ký / đăng nhập |
| Teacher | Người dùng | Giáo viên sở hữu lớp và đề thi | Quản lý lớp, soạn đề, giao bài, chấm bài, xem thống kê |
| Student | Người dùng | Học sinh tham gia lớp bằng mã | Làm bài được giao, xem kết quả |
| Dịch vụ AI | Hệ thống ngoài | LLM trả gợi ý chấm Writing (SHOULD) | Không tự ghi hay công bố điểm |

### **2.2 Ma trận phân quyền**

| Chức năng | Teacher | Student |
| --- | --- | --- |
| Tạo, sửa, lưu trữ lớp; tạo buổi học | Lớp mình sở hữu | – |
| Xem danh sách học sinh, xóa học sinh khỏi lớp | Lớp mình sở hữu | – |
| Tham gia lớp bằng mã, xem lịch học | – | Lớp mình tham gia |
| Soạn, lưu nháp, xuất bản đề | Đề mình tạo | – |
| Giao bài, xem danh sách nộp bài | Lớp mình sở hữu | – |
| Làm bài thi | – | Bài được giao cho lớp mình |
| Chấm Writing và Speaking, công bố điểm | Lớp mình sở hữu | – |
| Tải audio, hình cho đề | Đề mình tạo | – |
| Thu và gửi bản ghi | – | Lượt làm của mình |
| Nghe bản ghi Speaking | Bài thuộc lớp mình sở hữu | Bài của mình |
| Xem điểm, nhận xét, đáp án | Học sinh trong lớp mình | Của mình, theo FR-GRD-05, 06 |
| Dashboard lớp, xuất CSV | Lớp mình sở hữu | – |

### **2.3 Yêu cầu xác thực**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-AUTH-01 | Người dùng đăng ký bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò Teacher hoặc Student. Email là duy nhất. | MUST |
| FR-AUTH-02 | Người dùng đăng nhập bằng email + mật khẩu; đăng xuất thì phiên đăng nhập kết thúc và các trang cần đăng nhập không truy cập được nữa. | MUST |
| FR-AUTH-03 | Hệ thống kiểm tra vai trò và quyền sở hữu với mọi yêu cầu truy cập dữ liệu, không chỉ ẩn chức năng trên giao diện; ví dụ học sinh chỉ xem được lớp mình đã tham gia. | MUST |
| FR-AUTH-04 | Người chưa đăng nhập xem được trang giới thiệu sản phẩm và mở form đăng ký, đăng nhập ngay trên trang đó. Tính năng chưa có trong app phải ghi nhãn "Sắp có". | SHOULD |

Quy tắc và ngoại lệ (UC-01):

- Đăng ký thành công thì đăng nhập luôn và chuyển tới trang chủ theo vai trò.
- Email đã dùng hoặc mật khẩu dưới 8 ký tự: không tạo tài khoản, báo lỗi tại ô tương ứng, giữ các ô đã nhập trừ mật khẩu.
- Sai email hoặc mật khẩu: hiện một thông báo chung, không nói rõ sai ô nào (đề xuất).
- Phiên hết hạn sau 24 giờ (NFR-SEC-01): yêu cầu tiếp theo bị từ chối và người dùng về trang Đăng nhập; nếu đang thi, bài làm vẫn được lưu cục bộ trên máy và khôi phục lại cùng thời gian còn lại theo server sau khi đăng nhập lại (FR-TAKE-07); phần chưa đồng bộ chỉ được tính nếu đăng nhập lại và đồng bộ trước thời điểm kết thúc + 30 giây. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi.
- Student gọi trực tiếp API của Teacher hoặc của lớp không tham gia: server trả lỗi không có quyền và không trả dữ liệu.
- Trang giới thiệu (FR-AUTH-04, `CR-12`) nằm ở `/`; `/login` và `/register` mở sẵn form tương ứng trên cùng trang. Người đã đăng nhập mở `/` thì được chuyển tới trang chủ theo vai trò.
- Trang giới thiệu không hiển thị dữ liệu thật của lớp hoặc học sinh, và không đưa lời chứng thực hay số liệu chưa kiểm chứng.

## **3. Quản lý lớp học (CLS) và giao bài (ASG)**

Teacher tạo lớp, chia sẻ mã tham gia 6 ký tự, lên lịch buổi học với link Google Meet/Zoom dán tay và giao đề đã xuất bản có deadline. Hệ thống không tích hợp trực tiếp với Meet/Zoom.

### **3.1 Quản lý lớp học (UC-02, UC-03)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-CLS-01 | Teacher tạo, sửa và lưu trữ (archive) lớp với tên, mô tả, band mục tiêu. | MUST |
| FR-CLS-02 | Mỗi lớp có mã tham gia 6 ký tự; Teacher có thể tạo lại mã. | MUST |
| FR-CLS-03 | Student nhập mã lớp để tham gia; một học sinh có thể học nhiều lớp. | MUST |
| FR-CLS-04 | Teacher xem danh sách học sinh trong lớp và xóa học sinh khỏi lớp. | MUST |
| FR-CLS-05 | Teacher tạo buổi học (ngày, giờ bắt đầu, giờ kết thúc, link Google Meet/Zoom dán tay). | MUST |
| FR-CLS-06 | Student xem lịch các buổi sắp tới của mọi lớp và bấm vào link phòng học. | MUST |
| FR-CLS-07 | Sau khi buổi học kết thúc, Teacher viết nhận xét riêng cho từng học sinh; học sinh đó xem được nhận xét. | SHOULD |

Quy tắc và ngoại lệ:

- Lưu trữ lớp thay cho xóa; dữ liệu bài làm được giữ. Lớp đã lưu trữ ẩn khỏi danh sách lớp đang học của học sinh, mã tham gia hết hiệu lực, không nhận bài giao hay buổi học mới; học sinh vẫn xem lại bài và kết quả cũ (chỉ đọc). Không cho lưu trữ khi lớp còn Attempt chưa đóng hoặc bài được giao chưa qua deadline.
- Tạo lại mã: mã cũ không còn dùng để tham gia được; học sinh đã trong lớp không bị ảnh hưởng.
- Giờ kết thúc không sau giờ bắt đầu, hoặc link không phải URL hợp lệ: không lưu buổi học, báo lỗi tại ô tương ứng.
- Xóa học sinh khỏi lớp phải xác nhận; học sinh đó không còn thấy lớp, bài được giao, kết quả và lịch của lớp; Teacher vẫn giữ điểm cũ của học sinh đó. Không cho xóa khi học sinh còn Attempt chưa đóng trong lớp.
- Khi tham gia, hệ thống hiện tên lớp và tên giáo viên để Student xác nhận. Mã không tồn tại hoặc đã bị tạo lại: báo "Mã lớp không hợp lệ". Đã ở trong lớp: mở trang lớp, không ghi danh lần hai.
- Nhận xét buổi học (FR-CLS-07) chỉ học sinh được nhận xét xem được.

### **3.2 Giao bài (UC-05)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-ASG-01 | Teacher giao một đề đã xuất bản cho một lớp, gồm: thời điểm mở, deadline, thời lượng làm bài (phút). | MUST |
| FR-ASG-02 | Ngoài khoảng \[mở, deadline\], hệ thống không cho bắt đầu làm bài; cổng tự đóng khi quá deadline. | MUST |
| FR-ASG-03 | Student thấy danh sách bài được giao với trạng thái: Chưa mở / Đang mở / Đã nộp / Đã chấm / Quá hạn. | MUST |
| FR-ASG-04 | Teacher xem danh sách nộp bài của từng bài được giao: ai đã nộp, nộp lúc nào, điểm, ai chưa nộp. | MUST |
| FR-ASG-05 | Teacher giao đề của cả 4 kỹ năng. Với Listening và Speaking, hệ thống điền sẵn thời lượng tối thiểu, chặn giá trị nhỏ hơn và hiện đúng 5 trạng thái cho Student. (BR-ASG-01, 09, 10, 11) | MUST |

Trạng thái Student thấy (FR-ASG-03; cột "Khi nào" là cách hiểu đề xuất của Use Case Specification):

| Trạng thái | Khi nào |
| --- | --- |
| Chưa mở | Trước thời điểm mở |
| Đang mở | Trong khoảng \[mở, deadline\] và chưa nộp |
| Đã nộp | Đã nộp, chưa có điểm công bố (bài Writing hoặc Speaking chờ chấm) |
| Đã chấm | Reading hoặc Listening đã tự chấm, hoặc Writing, Speaking đã được công bố |
| Quá hạn | Qua deadline mà chưa bắt đầu làm |

Quy tắc và ngoại lệ:

- Thời điểm kết thúc của một lượt làm = mốc sớm hơn giữa (lúc bắt đầu + thời lượng) và deadline. Ví dụ: thời lượng 60 phút, deadline 22:00, bắt đầu lúc 21:30 thì chỉ còn 30 phút.
- Mỗi học sinh có tối đa 1 Attempt cho mỗi bài được giao.
- Đề còn Nháp thì không cho giao; hệ thống nhắc xuất bản đề trước. Đề Reading chưa có bảng quy đổi cho đúng số câu cũng không giao được.
- Deadline không sau thời điểm mở, hoặc thời lượng không phải số phút dương: không tạo Assignment, báo lỗi tại ô tương ứng.
- Học sinh tham gia lớp sau khi bài đã được giao vẫn thấy bài và làm được nếu còn trong khoảng \[mở, deadline\] (đề xuất).

## **4. Soạn đề (EXM)**

Teacher soạn đề Reading 1–3 passage với 3 dạng câu và đề Writing Task 2; form nhập đổi theo dạng câu, và đề thiếu đáp án không xuất bản được (UC-04). AI tự tách đề từ văn bản thô nằm ngoài phạm vi MVP.

### **4.1 Yêu cầu**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-EXM-01 | Teacher tạo đề Reading gồm 1–3 passage. Mỗi passage có tiêu đề và nội dung do Teacher dán vào (giữ nguyên xuống dòng, chia đoạn). Mỗi passage chứa các nhóm câu hỏi; mỗi nhóm có một đoạn hướng dẫn (ví dụ "Questions 1–5: Do the following statements agree…"). | MUST |
| FR-EXM-02 | Khi thêm câu hỏi, Teacher chọn dạng câu và giao diện hiển thị form nhập tương ứng (bảng 4.2). Câu mới mặc định lấy dạng của câu liền trước. | MUST |
| FR-EXM-03 | Teacher tạo đề Writing Task 2 gồm đề bài và số từ tối thiểu (mặc định 250). | MUST |
| FR-EXM-04 | Đề có 2 trạng thái Nháp / Đã xuất bản; đề được lưu nháp bất kỳ lúc nào. Chỉ xuất bản được khi mọi câu đủ trường bắt buộc và có đáp án; câu nào thiếu được đánh dấu cảnh báo. Đề đã được giao thì bị khóa toàn bộ nội dung ảnh hưởng tới hiển thị và chấm điểm (passage, nhóm câu, câu hỏi, thứ tự câu, đáp án, đề bài và số từ tối thiểu); chỉ tiêu đề còn sửa được. Muốn đổi nội dung thì tạo đề mới. | MUST |
| FR-EXM-05 | Khi đề chưa được giao, Teacher thêm, xóa, đổi thứ tự câu và nhóm câu; số thứ tự câu tự đánh lại liên tục trong toàn đề. | MUST |
| FR-EXM-06 | Hỗ trợ thêm dạng Matching Headings; thêm dạng mới không làm thay đổi các dạng đã có. | SHOULD |
| FR-EXM-07 | Teacher tạo đề Listening gồm 1–4 part. Mỗi part có audio, transcript tùy chọn và các nhóm câu hỏi có hướng dẫn, dùng dạng Multiple Choice và Điền từ. (BR-EXM-08) | MUST |
| FR-EXM-08 | Teacher tải audio lên, thấy tiến độ, thời lượng, nghe thử và thay file khi đề chưa giao. File sai loại hoặc quá dung lượng bị từ chối. (BR-EXM-09, BR-MED-01) | MUST |
| FR-EXM-09 | Teacher tạo đề Speaking gồm câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, có xem trước tổng thời gian. (BR-EXM-10) | MUST |
| FR-EXM-10 | Hệ thống kiểm tra điều kiện xuất bản và khóa nội dung sau khi giao cho đề Listening và Speaking, như FR-EXM-04. (BR-EXM-07, 11) | MUST |
| FR-EXM-11 | Teacher tạo đề Writing gồm Task 1 có hình, Task 2 hoặc cả hai. (BR-EXM-12) | MUST |
| FR-EXM-12 | Hỗ trợ dạng Matching Information và Matching Features. (BR-EXM-13) | SHOULD |
| FR-EXM-13 | Hỗ trợ dạng Multiple Choice nhiều đáp án, kèm bảng band cho các đề có số câu khác 13 và 40. (BR-EXM-13, BR-GRD-01) | SHOULD |
| FR-EXM-14 | Hỗ trợ dạng gắn nhãn bản đồ, sơ đồ trên hình. (BR-EXM-13) | SHOULD |

### **4.2 Form nhập theo dạng câu**

| Dạng câu | Nội dung Teacher nhập | Đáp án |
| --- | --- | --- |
| Multiple Choice | Đề câu hỏi và 2–6 lựa chọn A, B, C… | 1 lựa chọn đúng |
| True/False/Not Given | Nhận định và biến thể TFNG hoặc YNNG | 1 trong 3 giá trị |
| Điền từ | Câu có chỗ trống đánh dấu \_\_\_ và giới hạn số từ | Danh sách các cách điền được chấp nhận, không phân biệt hoa thường |

### **4.3 Quy tắc và ngoại lệ**

- Đổi dạng của câu đã nhập dữ liệu: hệ thống hỏi xác nhận vì các trường không tương thích với dạng mới sẽ bị xóa.
- Xuất bản khi còn câu thiếu trường bắt buộc hoặc thiếu đáp án: không xuất bản, đề vẫn ở Nháp, các câu lỗi được đánh dấu và màn hình cuộn tới câu lỗi đầu tiên.
- Đề Writing chỉ xuất bản được khi đề bài không rỗng.
- Đề đã giao cho lớp thì bị khóa toàn bộ nội dung và đáp án (chỉ tiêu đề còn sửa được), để điểm và câu trả lời của các bài đã nộp không bị lệch; muốn đổi nội dung thì tạo đề mới.

Tiêu chí nghiệm thu :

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

## **5. Làm bài thi (TAKE)**

Phòng thi là điểm nhấn kỹ thuật chính của MVP (UC-06): bố cục giống IELTS on Computer, học sinh không mất bài khi mất mạng hoặc tải lại trang, và không gian lận được thời gian bằng cách đổi giờ máy.

### **5.1 Yêu cầu**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-TAKE-01 | Khi Student bấm Bắt đầu, hệ thống tạo một Attempt, ghi thời điểm bắt đầu và xác định thời điểm kết thúc là mốc sớm hơn giữa (thời điểm bắt đầu + thời lượng) và deadline. | MUST |
| FR-TAKE-02 | Giao diện Reading chia đôi: passage bên trái, câu hỏi bên phải, kéo được thanh chia để đổi độ rộng; mỗi bên cuộn độc lập. | MUST |
| FR-TAKE-03 | Thanh điều hướng câu hỏi ở chân trang hiển thị trạng thái đã trả lời / chưa trả lời / đánh dấu xem lại, bấm vào để nhảy tới câu. | MUST |
| FR-TAKE-04 | Đồng hồ đếm ngược hiển thị thời gian còn lại đến thời điểm kết thúc do hệ thống xác định (FR-TAKE-01); đổi màu cảnh báo khi còn 5 phút. | MUST |
| FR-TAKE-05 | Giao diện Writing có đề bài bên trái, ô soạn thảo bên phải và bộ đếm từ cập nhật theo thời gian thực. | MUST |
| FR-TAKE-06 | Mọi thay đổi câu trả lời được tự lưu (chi tiết ở NFR-REL-01). | MUST |
| FR-TAKE-07 | Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server. Khi tải lại trang hoặc đăng nhập trên máy khác trong lúc Attempt còn hạn, học sinh vào lại đúng Attempt đó, khôi phục câu trả lời (giữ bản cập nhật sau cùng theo NFR-REL-03) và thời gian còn lại theo giờ server. | MUST |
| FR-TAKE-08 | Student bấm Nộp bài, xác nhận qua hộp thoại hiển thị số câu chưa trả lời. | MUST |
| FR-TAKE-09 | Khi hết giờ, bài được tự động nộp; nếu thiết bị của học sinh mất kết nối hoặc đã đóng, hệ thống vẫn tự đóng Attempt bằng bản lưu cuối cùng | MUST |
| FR-TAKE-10 | Student đánh dấu "Xem lại" cho từng câu. | MUST |
| FR-TAKE-11 | Phòng thi Listening có thử loa, tải trước audio, câu hỏi theo part, thanh điều hướng câu, đánh dấu xem lại và đồng hồ. (BR-TAKE-01, 08) | MUST |
| FR-TAKE-12 | Audio phát đúng một lần, không tua, không phát lại. Tải lại trang thì nghe tiếp từ vị trí đã ghi nhận. (BR-TAKE-09, 10) | MUST |
| FR-TAKE-13 | Trước bài Speaking, Student cấp quyền micro, thu thử, nghe lại và xác nhận thông báo về bản ghi. (BR-TAKE-11, BR-MED-03) | MUST |
| FR-TAKE-14 | Phòng thi Speaking hiện từng câu hỏi, đếm thời gian chuẩn bị và trả lời, tự thu và tự sang câu kế. (BR-TAKE-12) | MUST |
| FR-TAKE-15 | Bản ghi được lưu trên máy, tự gửi và gửi lại khi có mạng. Student thấy trạng thái từng bản ghi và số câu chưa có bản ghi khi nộp bài. (BR-TAKE-13, 14, 15) | MUST |
| FR-TAKE-16 | Phòng thi Writing cho chuyển qua lại giữa Task 1 và Task 2, mỗi task có bộ đếm từ riêng. (BR-EXM-12) | MUST |

### **5.2 Bố cục phòng thi**

| Thành phần | Reading | Writing Task 2 |
| --- | --- | --- |
| Bố cục | Passage trái, câu hỏi phải; kéo thanh chia; mỗi bên cuộn độc lập | Đề bài trái, ô soạn thảo phải |
| Thanh trên cùng | Tên thí sinh và đồng hồ đếm ngược; đổi màu khi còn 5 phút | Như Reading |
| Thanh dưới cùng | Điều hướng câu: đã trả lời / chưa trả lời / xem lại | Không có |
| Công cụ | Đánh dấu "Xem lại" từng câu | Bộ đếm từ thời gian thực |

Bố cục Listening và Speaking (Sprint 3 (mới)):

| Thành phần | Listening | Speaking |
| --- | --- | --- |
| Bố cục | Thanh trạng thái audio ở trên, câu hỏi của part hiện tại ở giữa | Một câu hỏi hoặc thẻ đề ở giữa, sóng âm và trạng thái thu bên dưới |
| Thanh trên cùng | Tên thí sinh, đồng hồ, chỉnh âm lượng | Tên thí sinh, đồng hồ chung, part hiện tại |
| Thanh dưới cùng | Điều hướng câu theo part | Tiến độ câu và trạng thái gửi từng bản ghi |
| Công cụ | Đánh dấu Xem lại | Nút Xong câu này; ô ghi chú ở Part 2, không nộp |

Font không chân, chỉ hỗ trợ máy tính từ 1280 × 720 (NFR-USA-01).

### **5.3 Quy tắc và ngoại lệ**

- Ngoài khoảng \[mở, deadline\] hoặc đã nộp bài này: nút Bắt đầu bị khóa, không tạo Attempt.
- Đồng hồ đếm về thời điểm kết thúc theo giờ hệ thống, không theo giờ máy (NFR-TIME-01).
- Mỗi thay đổi được lưu trên thiết bị trong 1 giây và đồng bộ lên hệ thống chậm nhất 10 giây sau thay đổi (NFR-REL-01).
- Mất mạng: tiếp tục làm bài, lưu cục bộ, hiện thanh "Đang offline – bài vẫn được lưu trên máy"; có mạng lại thì tự đồng bộ. Câu trả lời offline chỉ được tính nếu đồng bộ trước thời điểm kết thúc + 30 giây; khi còn dưới 5 phút mà vẫn offline, giao diện cảnh báo cần kết nối lại (NFR-REL-02, NFR-TIME-02).
- Tải lại trang: trước khi tải lại, hệ thống cố gắng đồng bộ bài làm lên server. Khi vào lại hoặc mở trên máy khác còn hạn thì vào lại đúng Attempt đó, khôi phục câu trả lời (ưu tiên bản cập nhật sau cùng) và giữ nguyên thời gian còn lại theo giờ server (FR-TAKE-07, NFR-REL-03).
- Hết giờ: bài tự nộp. Nếu thiết bị mất kết nối hoặc đã đóng, hệ thống tự đóng Attempt sau 30 giây ân hạn bằng bản lưu cuối cùng có trước thời điểm kết thúc (NFR-TIME-02).
- Bài nộp đến trong 30 giây ân hạn: hệ thống nhận, nhưng chỉ tính các câu trả lời có thời điểm cập nhật trước thời điểm kết thúc (theo giờ server, NFR-TIME-01).
- Bài Writing chưa đủ số từ tối thiểu vẫn nộp được; hộp thoại xác nhận nêu số từ hiện tại so với số từ tối thiểu (đề xuất).
- Dữ liệu đề gửi tới Student trong lúc làm bài không chứa đáp án (NFR-SEC-02); thời điểm kết thúc và việc chấp nhận câu trả lời do server quyết định, client chỉ hiển thị (NFR-TIME-01, NFR-TIME-02).

Tiêu chí nghiệm thu (SRS 5.3) :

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

## **6. Chấm bài và kết quả (GRD)**

Reading được chấm tự động ngay khi nộp; Writing do Teacher chấm trên màn hình chia đôi theo 4 tiêu chí TR, CC, LR, GRA (UC-07, UC-08). Gợi ý AI là SHOULD và không bao giờ tự công bố điểm.

### **6.1 Yêu cầu**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-GRD-01 | Bài Reading được chấm tự động ngay khi nộp: đếm số câu đúng và quy đổi ra band theo bảng quy đổi ứng với số câu của đề (mục 1.4). | MUST |
| FR-GRD-02 | Màn hình chấm Writing chia đôi: bài làm (kèm số từ) bên trái, form chấm bên phải. | MUST |
| FR-GRD-03 | Form chấm có 4 tiêu chí TR, CC, LR, GRA; mỗi tiêu chí nhận điểm 0–9 bước 0,5 và một ô nhận xét. | MUST |
| FR-GRD-04 | Band tổng = trung bình 4 tiêu chí, làm tròn theo quy tắc IELTS (.25 lên .5; .75 lên số nguyên kế tiếp). | MUST |
| FR-GRD-05 | Teacher lưu nháp hoặc công bố kết quả; Student chỉ thấy điểm Writing sau khi công bố. | MUST |
| FR-GRD-06 | Ngay sau khi nộp bài Reading và hệ thống chấm tự động xong (`CR-11`), chính chủ bài làm xem lại bài Reading với đáp án đúng/sai từng câu; bài chưa nộp (`in_progress`) không được truy cập đáp án. Với câu Multiple Choice, câu trả lời và đáp án hiện bằng nhãn A, B, C kèm nội dung lựa chọn. | MUST |
| FR-GRD-07 | AI gợi ý chấm: Teacher bấm "Gợi ý AI"; hệ thống xử lý mà không chặn thao tác của Teacher, rồi hiển thị band dự kiến cho 4 tiêu chí và danh sách lỗi ngữ pháp/từ vựng kèm trích dẫn. Teacher chấp nhận hoặc sửa, AI không tự công bố điểm. | SHOULD |
| FR-GRD-08 | Bài Listening được chấm tự động khi nộp và quy đổi band theo bảng Listening. (BR-GRD-07) | MUST |
| FR-GRD-09 | Sau deadline + 30 giây, Student xem đáp án từng câu, transcript và nghe lại audio. (BR-GRD-02, 08) | MUST |
| FR-GRD-10 | Màn hình chấm Speaking chia đôi: câu hỏi và trình phát bên trái, form FC, LR, GRA, P bên phải. (BR-GRD-09, BR-TAKE-15) | MUST |
| FR-GRD-11 | Teacher lưu nháp hoặc công bố điểm Speaking. Student chỉ thấy điểm, nhận xét và band sau khi công bố. (BR-GRD-10, 11) | MUST |
| FR-GRD-12 | Màn hình chấm Writing hiện đề bài và số từ tối thiểu cạnh bài làm. (BR-GRD-03) | MUST |
| FR-GRD-13 | Teacher chấm riêng Task 1 và Task 2, hệ thống tính band chung có trọng số. (BR-GRD-12) | MUST |
| FR-GRD-14 | Màn xem lại hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích. (BR-GRD-02) | SHOULD |

### **6.2 Quy tắc chấm Reading**

- Multiple Choice và TFNG/YNNG: đúng khi trùng đáp án.
- Điền từ: đúng khi trùng một trong các cách điền được chấp nhận, không phân biệt hoa thường. Bỏ khoảng trắng thừa hai đầu và tính sai nếu vượt giới hạn số từ (đề xuất).
- Câu bỏ trống tính sai.
- Band quy đổi theo bảng cấu hình ứng với số câu của đề: đề 40 câu dùng bảng Academic, đề có số câu khác dùng bảng riêng đã được nhóm xác nhận; không quy đổi tuyến tính.
- Trong lúc đang làm bài (`in_progress`), server tuyệt đối không gửi đáp án trong dữ liệu trả về (NFR-SEC-02). Ngay sau khi nộp và chấm xong (`CR-11`), chính chủ bài làm xem được đáp án từng câu Reading; học sinh khác vẫn bị chặn.

### **6.3 Quy tắc chấm Writing**

Trung bình 4 tiêu chí được làm tròn về nửa band gần nhất. Các ví dụ dưới đây dùng được làm unit test:

| TR | CC | LR | GRA | Trung bình | Band tổng |
| --- | --- | --- | --- | --- | --- |
| 6.5 | 6 | 6 | 6 | 6.125 | 6.0 |
| 6.5 | 6.5 | 6 | 6 | 6.25 | 6.5 |
| 7 | 6.5 | 6.5 | 6.5 | 6.625 | 6.5 |
| 7 | 7 | 6.5 | 6.5 | 6.75 | 7.0 |

- Lưu nháp: Student chưa thấy gì, bài hiện trạng thái Đã nộp.
- Còn tiêu chí chưa có điểm: không cho công bố, đánh dấu tiêu chí còn thiếu (đề xuất).
- Kết quả chấm ghi người chấm; sau khi công bố, Student thấy điểm 4 tiêu chí, nhận xét từng tiêu chí và band tổng.

Đề Writing hai task: band chung = (trung bình Task 1 + 2 × trung bình Task 2) / 3, chỉ làm tròn một lần ở bước cuối (BR-GRD-12). Ví dụ: 6.0 và 7.0 cho band 6.5; 5.0 và 6.5 cho band 6.0. Gợi ý AI chỉ hỗ trợ Task 2.

### **6.3A Quy tắc chấm Listening và Speaking**

- Listening dùng quy tắc so đáp án của Reading và bảng band riêng cho đề 40 câu (BR-GRD-07).
- Speaking có một bộ điểm FC, LR, GRA, P cho cả bài; band là trung bình 4 tiêu chí, làm tròn như Writing (BR-GRD-09, 10).
- Không công bố điểm Speaking khi thiếu tiêu chí hoặc khi còn bản ghi đang trong 15 phút chờ (BR-GRD-11).

### **6.4 Gợi ý AI (FR-GRD-07)**

1. Teacher bấm "Gợi ý AI"; hệ thống xác nhận đã tiếp nhận trong vòng 300 ms và hiện trạng thái đang xử lý. Teacher vẫn chấm tay được trong lúc chờ.
1. Hệ thống gửi bài tới Dịch vụ AI và kiểm tra kết quả: đúng định dạng, band trong 0–9 bước 0,5.
1. Hệ thống hiển thị band dự kiến cho 4 tiêu chí và danh sách lỗi kèm trích dẫn từ bài.
1. Teacher chấp nhận hoặc sửa từng điểm rồi tiếp tục chấm như bình thường.

Ngoại lệ: kết quả sai định dạng thì tự thử lại tối đa 2 lần rồi báo lỗi (NFR-SEC-04); quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại) hoặc dịch vụ không hoạt động thì báo thất bại kèm nút Thử lại, điểm Teacher đã nhập vẫn còn nguyên (NFR-PERF-02).

## **7. Thống kê (DSH) và thông báo (NTF)**

Chỉ trang chủ Student là MUST; dashboard lớp, biểu đồ tiến bộ, xuất CSV và thông báo trong ứng dụng đều là SHOULD. SRS chưa có use case cho nhóm này (xem mục 8).

### **7.1 Thống kê**

| Mã | Yêu cầu | Ưu tiên | Sprint |
| --- | --- | --- | --- |
| FR-DSH-01 | Trang chủ của Student hiển thị bài sắp đến hạn và buổi học sắp tới. | MUST | S2 |
| FR-DSH-02 | Dashboard lớp cho Teacher: tỷ lệ nộp bài và band trung bình của từng bài được giao. | SHOULD | Khi dư năng lực (P1-2) |
| FR-DSH-03 | Biểu đồ đường band Reading và Writing theo thời gian của một học sinh; Teacher và chính học sinh đó xem được. | SHOULD | Khi dư năng lực (P1-7) |
| FR-DSH-04 | Teacher xuất bảng điểm của lớp ra CSV. | SHOULD | Khi dư năng lực (P1-3) |

Màn hình thống kê và dashboard hiển thị dữ liệu dưới 1 giây với dữ liệu mẫu 50 học sinh × 20 bài được giao (NFR-PERF-04).

### **7.2 Thông báo**

| Mã | Yêu cầu | Ưu tiên | Sprint |
| --- | --- | --- | --- |
| FR-NTF-01 | Thông báo trong ứng dụng (biểu tượng chuông) khi có bài mới được giao hoặc bài Writing đã được công bố điểm. | SHOULD | Khi dư năng lực (P1-4) |
| FR-NTF-02 | Nhắc hạn trong ứng dụng khi bài được giao còn dưới 24 giờ mà học sinh chưa nộp. | SHOULD | Khi dư năng lực (P1-4) |

Thông báo qua email hoặc Zalo nằm ngoài phạm vi MVP (SRS 7.2).

## **8. Truy vết use case – yêu cầu**

8 use case phủ 51/53 FR MUST; FR-ASG-03, FR-DSH-01 (MUST) và 5 FR SHOULD chưa gắn với use case nào trong SRS mục 5.1.

| Use case | Tác nhân | FR MUST | FR SHOULD | NFR chính | Bước demo |
| --- | --- | --- | --- | --- | --- |
| UC-01 Đăng ký / đăng nhập | Guest | AUTH-01, 02, 03 | AUTH-04 | SEC-01 | – |
| UC-02 Quản lý lớp và buổi học | Teacher | CLS-01, 02, 04, 05 | CLS-07 | – | – |
| UC-03 Tham gia lớp bằng mã | Student | CLS-03, 06 | – | – | – |
| UC-04 Soạn đề 4 kỹ năng | Teacher | EXM-01..05, 07..11 | EXM-06, 12, 13, 14 | SEC-05, 06 | 1 |
| UC-05 Giao bài cho lớp | Teacher | ASG-01, 02, 04, 05 | – | – | 2, 6 |
| UC-06 Làm bài thi | Student | TAKE-01..16 | – | REL-01..05, TIME-01..03, SEC-02, 05, 06, USA-01, 03, PERF-05 | 3 |
| UC-07 Chấm Writing và Speaking theo rubric | Teacher, Dịch vụ AI | GRD-02..05, 10..13 | GRD-07 | PERF-02, SEC-04, 05 | 5 |
| UC-08 Xem kết quả và đáp án | Student | GRD-01, 06, 08, 09 | GRD-14 | SEC-02, 05 | 4 |

Yêu cầu chưa thuộc use case nào (theo Use Case Specification mục 11):

| Yêu cầu | Ưu tiên | Đề xuất |
| --- | --- | --- |
| FR-ASG-03 Danh sách bài được giao và trạng thái | MUST | Thêm vào cột "Yêu cầu liên quan" của UC-05 trong SRS |
| FR-DSH-01 Trang chủ Student | MUST | Thêm UC-09 "Xem trang chủ và thống kê" |
| FR-DSH-02, 03, 04 Dashboard lớp, biểu đồ, xuất CSV | SHOULD | Gộp vào UC-09 |
| FR-NTF-01, 02 Thông báo, nhắc hạn | SHOULD | Ghi là luồng mở rộng của UC-05 và UC-07 |

Bước 6 của demo (dashboard lớp) dùng FR-DSH-02, nên UC-09 cần có trước buổi bảo vệ nếu nhóm giữ bước này.

## **9. Ràng buộc phi chức năng gắn với tính năng**

NFR đầy đủ (26 yêu cầu) nằm trong SRS mục 4; bảng dưới chỉ nêu các NFR làm thay đổi hành vi chức năng.

| Mã | Ràng buộc | Áp dụng cho | Ưu tiên |
| --- | --- | --- | --- |
| NFR-REL-01 | Lưu trên thiết bị trong 1 giây, đồng bộ lên hệ thống chậm nhất 10 giây | FR-TAKE-06, 07 | MUST |
| NFR-REL-02 | Mất mạng vẫn làm bài được, hiện thanh offline, tự đồng bộ khi có mạng; chỉ tính nếu đồng bộ trước thời điểm kết thúc + 30 giây | FR-TAKE-06 | MUST |
| NFR-REL-03 | Trước khi tải lại trang cố gắng đồng bộ bài làm. Khi khôi phục, giữ bản cập nhật sau cùng của từng câu (thời điểm cập nhật theo NFR-TIME-01) cùng thời gian còn lại theo giờ hệ thống | FR-TAKE-07 | MUST |
| NFR-TIME-01 | Thời gian do hệ thống quyết định; đổi giờ thiết bị không đổi thời gian còn lại; client không gửi thời gian; thời điểm cập nhật câu trả lời tính theo giờ server, không theo giờ máy | FR-TAKE-01, 04 | MUST |
| NFR-TIME-02 | Nhận bài trễ tối đa 30 giây; sau đó tự đóng Attempt bằng bản lưu cuối trước thời điểm kết thúc | FR-TAKE-09 | MUST |
| NFR-SEC-01 | Mật khẩu chỉ lưu dạng băm một chiều có salt; phiên hết hạn sau 24 giờ; phải đăng nhập lại trước khi bắt đầu thi nếu phiên không đủ thời gian làm bài | FR-AUTH-01, 02 | MUST |
| NFR-SEC-02 | Dữ liệu đề gửi Student trong lúc làm bài không chứa đáp án; đáp án chỉ gửi sau deadline + 30 giây ân hạn | FR-TAKE-01, FR-GRD-06 | MUST |
| NFR-USA-01 | Bố cục giống IELTS on Computer: thanh trên có tên thí sinh và đồng hồ, thanh điều hướng câu ở dưới, font không chân | FR-TAKE-02..05 | MUST |
| NFR-PERF-01 | Thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) p95 dưới 500 ms với 50 học sinh × 20 bài được giao | Mọi module | MUST |
| NFR-PERF-02 | Gợi ý AI không chặn giao diện: xác nhận trong 300 ms, có trạng thái xử lý, quá 90 giây thì báo thất bại | FR-GRD-07 | SHOULD |
| NFR-SEC-04 | Kết quả AI được kiểm tra định dạng và miền giá trị, thử lại tối đa 2 lần | FR-GRD-07 | SHOULD |
| NFR-PERF-04 | Thống kê và dashboard dưới 1 giây | FR-DSH-02, 03 | SHOULD |
| NFR-REL-04 | Bản ghi đang thu được lưu trên máy theo từng khúc tối đa 5 giây. Đóng tab hoặc tải lại trang làm mất nhiều nhất 5 giây cuối. | FR-TAKE-15 | MUST |
| NFR-REL-05 | Sau khi audio đã tải xong, mất mạng không làm gián đoạn việc nghe và trả lời. | FR-TAKE-11 | MUST |
| NFR-TIME-03 | Server nhận file bản ghi tối đa 15 phút sau giờ kết thúc, chỉ với bản ghi đã đăng ký trước giờ kết thúc + 30 giây. | FR-TAKE-15 | MUST |
| NFR-SEC-05 | Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền. | FR-EXM-08, FR-GRD-10, 11 | MUST |
| NFR-SEC-06 | Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu. | FR-EXM-08, FR-TAKE-15 | MUST |
| NFR-SEC-07 | Bản ghi Speaking tự xóa sau 90 ngày kể từ khi công bố điểm. | FR-TAKE-13 | SHOULD |
| NFR-USA-03 | Thu âm chạy trên Chrome, Edge và Firefox bản mới nhất. Trình duyệt không hỗ trợ được báo trước khi bắt đầu lượt làm. | FR-TAKE-13, 14 | MUST |
| NFR-PERF-05 | Audio của đề Listening 30 phút tải xong trong 20 giây với mạng 10 Mbps. | FR-TAKE-11 | SHOULD |

## **10. Tổng hợp phạm vi và câu hỏi mở**

Baseline MVP có 43 FR: 35 MUST nằm trọn trong 2 sprint (18 FR ở S1, 17 FR ở S2) và 8 SHOULD chỉ làm khi còn dư năng lực, mục tiêu tối thiểu 2/8. Sprint 3 (mới) thêm 18 MUST và 5 SHOULD theo CR-10 và CR-12.

### **10.1 Số yêu cầu theo module**

| Module | MUST | SHOULD | Sprint |
| --- | --- | --- | --- |
| AUTH – Xác thực | 3 | 1 | S1, S3M |
| CLS – Lớp học | 6 | 1 | S1 |
| EXM – Soạn đề | 10 | 4 | S1, S3M |
| ASG – Giao bài | 5 | 0 | S1, S3M |
| TAKE – Làm bài | 16 | 0 | S2, S3M |
| GRD – Chấm bài | 12 | 2 | S2, S3M |
| DSH – Thống kê | 1 | 3 | S2 |
| NTF – Thông báo | 0 | 2 | – |
| **Tổng** | **53** | **13** |  |

Thứ tự làm SHOULD khi còn dư năng lực (Product Description mục 1.3):

1. FR-GRD-07 Gợi ý chấm AI
1. FR-DSH-02 Dashboard lớp
1. FR-DSH-04 Xuất bảng điểm CSV
1. FR-NTF-01, 02 Thông báo và nhắc hạn
1. FR-CLS-07 Nhận xét sau buổi học
1. FR-EXM-06 Matching Headings
1. FR-DSH-03 Biểu đồ tiến bộ

### **10.2 Câu hỏi mở**

| \# | Câu hỏi | Nguồn | Ảnh hưởng |
| --- | --- | --- | --- |
| 1 | Đã chốt ngày 28/11/2026: lớp lưu trữ ẩn khỏi danh sách lớp đang học, mã hết hiệu lực; học sinh vẫn xem lại bài và kết quả cũ (BR-CLS-02). | UC-02 | FR-CLS-01, 02 |
| 2 | Đã chốt ngày 28/11/2026: Teacher vẫn giữ điểm cũ, học sinh không còn thấy lớp; không xóa được khi còn Attempt chưa đóng (BR-CLS-06). | UC-02 | FR-CLS-04, ASG-04 |
| 3 | Đã chốt ngày 01/12/2026 theo API contract v1.1: không hỗ trợ gia hạn deadline hoặc hủy bài đã giao trong MVP. | UC-05 | FR-ASG-01, 02 |
| 4 | Đã chốt ngày 01/12/2026 theo API contract v1.1: không sửa điểm Writing sau khi công bố trong MVP. | UC-07 | FR-GRD-05 |
| 5 | Xác nhận các quy tắc "(đề xuất)" của Use Case Specification: thông báo đăng nhập chung, học sinh vào lớp muộn, Writing thiếu số từ vẫn nộp, chuẩn hóa câu điền từ, chặn công bố khi thiếu tiêu chí. | Use Case Specification | AUTH-02, ASG-02, TAKE-08, GRD-01, GRD-05 |
| 6 | Đã chốt ngày 28/11/2026: 8 tuần gồm 3 tuần khởi tạo và 5 tuần phát triển (23/11 – 25/12/2026); SRS mục 1.1 và 2.4 đã cập nhật. | So sánh SRS và Kế hoạch dự án | SRS |
| 7 | Quy tắc làm tròn FR-GRD-04 là quy tắc của band tổng 4 kỹ năng; nên đối chiếu với cách tính điểm Writing của IDP/BC trước khi chốt unit test. | Rà soát FR-GRD-04 | FR-GRD-04 |
