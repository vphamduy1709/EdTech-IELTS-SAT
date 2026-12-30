# **SRS – Nền tảng luyện thi IELTS**

 ·

## **1. Giới thiệu**

### **1.1 Mục đích**

Tài liệu này đặc tả yêu cầu phần mềm (SRS) cho bản MVP của nền tảng luyện thi IELTS, thực hiện trong 8 tuần cho học phần Software Engineering: 3 tuần khởi tạo và đặc tả (Tuần 9–11), sau đó 5 tuần phát triển từ 23/11 đến 25/12/2026. Đây là căn cứ chung để nhóm thiết kế, lập trình, kiểm thử và nghiệm thu; mọi tính năng ngoài tài liệu này được xem là ngoài phạm vi.

**Mở rộng Sprint 3 (mới):** theo CR-10 (PO duyệt 27/12/2026), phạm vi thêm IELTS Listening, IELTS Speaking và Writing Task 1. Các mốc 8 tuần, 18/12/2026 và 25/12/2026 trong tài liệu này thuộc baseline MVP; lịch của Sprint 3 (mới) nằm trong `docs/planning/sprint-plan.md`.

### **1.2 Phạm vi sản phẩm**

Hệ thống là ứng dụng web giúp giáo viên IELTS quản lý lớp, soạn đề Reading/Writing, giao bài có deadline và chấm Writing theo rubric; học sinh làm bài trên giao diện mô phỏng thi máy.

Phạm vi gồm 2 mức ưu tiên:

- **MUST: bắt buộc hoàn thành, nằm trong luồng demo chính; bước demo nào dùng tính năng SHOULD là bước tùy chọn (mục 7.3).**
- **SHOULD: chỉ làm khi mọi MUST của module liên quan đã đạt Definition of Done và Sprint 1 đạt 100% kế hoạch, trước mốc chốt tính năng 18/12/2026.**

Các mức COULD và WON'T chỉ được liệt kê ở mục 7 để định hướng phát triển.

### **1.3 Thuật ngữ và viết tắt**

| Thuật ngữ | Ý nghĩa |
| --- | --- |
| SRS | Software Requirements Specification – đặc tả yêu cầu phần mềm |
| FR / NFR | Functional / Non-functional Requirement – yêu cầu chức năng / phi chức năng |
| MoSCoW | Phân loại ưu tiên Must – Should – Could – Won't |
| TR, CC, LR, GRA | 4 tiêu chí chấm IELTS Writing: Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy |
| TA | Task Achievement, tiêu chí của Writing Task 1 thay cho TR |
| FC, P | Fluency & Coherence và Pronunciation, hai tiêu chí riêng của Speaking (cùng LR và GRA) |
| TFNG | Dạng câu hỏi True / False / Not Given |
| Dạng câu | Kiểu câu hỏi (Multiple Choice, TFNG, Điền từ); quyết định form nhập của giáo viên và cách trả lời của học sinh |
| Attempt | Một lượt làm bài của học sinh cho một bài được giao |
| Assignment | Một đề thi được giao cho một lớp, có thời gian mở, deadline và thời lượng làm bài |
| Dịch vụ AI | Dịch vụ mô hình ngôn ngữ lớn bên ngoài, cung cấp gợi ý chấm Writing (FR-GRD-07) |

### **1.4 Tài liệu tham khảo**

- Kế hoạch sản phẩm ban đầu "Edtech SAT & IELTS" (PDF trong Project).
- IEEE 830 / ISO/IEC/IEEE 29148 – cấu trúc tài liệu đặc tả yêu cầu.
- IELTS Writing Band Descriptors (IDP / British Council) – cơ sở cho form chấm 4 tiêu chí.

## **2. Mô tả tổng quan**

### **2.1 Bối cảnh sản phẩm**

Sản phẩm là một ứng dụng web độc lập, người dùng truy cập qua trình duyệt, thay thế quy trình rời rạc Zalo + Google Forms của một lớp IELTS. Hệ thống tương tác với các tác nhân sau:

- **Teacher và Student:** sử dụng hệ thống qua trình duyệt web trên máy tính.
- **Dịch vụ AI:** cung cấp gợi ý chấm Writing (FR-GRD-07). Mọi chức năng MUST vẫn hoạt động khi dịch vụ này không khả dụng.
- **Dịch vụ họp trực tuyến (Google Meet / Zoom):** chỉ được liên kết qua đường dẫn do Teacher dán vào buổi học; hệ thống không tích hợp trực tiếp.

Tài liệu này không quy định kiến trúc, công nghệ hay cách triển khai; các quyết định đó thuộc tài liệu thiết kế, miễn là thỏa mãn các yêu cầu ở mục 3 và 4.

### **2.2 Vai trò người dùng**

| Vai trò | Mô tả | Quyền chính |
| --- | --- | --- |
| Teacher | Giáo viên sở hữu lớp và nội dung | Quản lý lớp, soạn đề, giao bài, chấm bài, xem thống kê |
| Student | Học sinh tham gia lớp bằng mã lớp | Làm bài được giao, xem kết quả |
| Guest | Người chưa đăng nhập | Chỉ xem trang giới thiệu và form đăng ký / đăng nhập |

### **2.3 Môi trường vận hành**

- Trình duyệt: Chrome, Edge, Firefox bản mới nhất; Safari hỗ trợ "best effort".
- Giao diện thi chỉ hỗ trợ máy tính, màn hình từ 1280 × 720.
- Triển khai: ứng dụng truy cập được qua URL công khai và chạy được trên máy cá nhân để phát triển, kiểm thử.

### **2.4 Ràng buộc**

- Thời gian: 8 tuần, gồm 3 tuần khởi tạo và đặc tả (Tuần 9–11) và 5 tuần phát triển (23/11 – 25/12/2026); chốt tính năng ngày 18/12/2026.
- Nhân lực: 4–5 sinh viên, chưa có kinh nghiệm phát triển web.
- Chi phí: chỉ dùng hạ tầng miễn phí; ngân sách dịch vụ AI dưới 10 USD cho toàn dự án.
- Ngôn ngữ giao diện: tiếng Việt; nội dung đề thi: tiếng Anh.
- Chỉ có một trung tâm (single-tenant); dữ liệu cần được tổ chức để có thể mở rộng thành nhiều trung tâm (multi-tenant) sau này.

### **2.5 Giả định**

- Giáo viên có quyền sử dụng nội dung đề thi mình nhập vào hệ thống.
- Dịch vụ AI hoạt động trong buổi demo; nếu không, giáo viên chấm Writing thủ công, không dùng gợi ý AI.
- Mỗi bài được giao chỉ cho làm 1 lần.
- Bảng quy đổi điểm Reading sang band được lưu dưới dạng cấu hình theo số câu của đề: đề 40 câu dùng bảng Academic phổ biến; đề có số câu khác dùng bảng riêng do nhóm xác nhận, không quy đổi tuyến tính về thang 40. Đề Reading chỉ được giao khi đã có bảng quy đổi cho đúng số câu.

## **3. Yêu cầu chức năng**

Hệ thống có 8 module với 66 yêu cầu: 53 MUST và 13 SHOULD (baseline MVP 43, Sprint 3 (mới) thêm 23). Mỗi yêu cầu có mã FR-<MODULE>-<số> để truy vết sang thiết kế, issue trên GitHub và test case.

### **3.1 Xác thực và phân quyền (AUTH)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-AUTH-01 | Người dùng đăng ký bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò Teacher hoặc Student. Email là duy nhất. | MUST |
| FR-AUTH-02 | Người dùng đăng nhập bằng email + mật khẩu; đăng xuất thì phiên đăng nhập kết thúc và các trang cần đăng nhập không truy cập được nữa. | MUST |
| FR-AUTH-03 | Hệ thống kiểm tra vai trò và quyền sở hữu với mọi yêu cầu truy cập dữ liệu, không chỉ ẩn chức năng trên giao diện; ví dụ học sinh chỉ xem được lớp mình đã tham gia. | MUST |
| FR-AUTH-04 | Người chưa đăng nhập xem được trang giới thiệu sản phẩm và mở form đăng ký, đăng nhập ngay trên trang đó. Tính năng chưa có trong app phải ghi nhãn "Sắp có". | SHOULD |

### **3.2 Quản lý lớp học (CLS)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-CLS-01 | Teacher tạo, sửa và lưu trữ (archive) lớp với tên, mô tả, band mục tiêu. | MUST |
| FR-CLS-02 | Mỗi lớp có mã tham gia 6 ký tự; Teacher có thể tạo lại mã. | MUST |
| FR-CLS-03 | Student nhập mã lớp để tham gia; một học sinh có thể học nhiều lớp. | MUST |
| FR-CLS-04 | Teacher xem danh sách học sinh trong lớp và xóa học sinh khỏi lớp. | MUST |
| FR-CLS-05 | Teacher tạo buổi học (ngày, giờ bắt đầu, giờ kết thúc, link Google Meet/Zoom dán tay). | MUST |
| FR-CLS-06 | Student xem lịch các buổi sắp tới của mọi lớp và bấm vào link phòng học. | MUST |
| FR-CLS-07 | Sau khi buổi học kết thúc, Teacher viết nhận xét riêng cho từng học sinh; học sinh đó xem được nhận xét. | SHOULD |

### **3.3 Soạn đề (EXM)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-EXM-01 | Teacher tạo đề Reading gồm 1–3 passage. Mỗi passage có tiêu đề và nội dung do Teacher dán vào (giữ nguyên xuống dòng, chia đoạn). Mỗi passage chứa các nhóm câu hỏi; mỗi nhóm có một đoạn hướng dẫn (ví dụ "Questions 1–5: Do the following statements agree…"). | MUST |
| FR-EXM-02 | Khi thêm câu hỏi, Teacher chọn dạng câu cho câu đó và giao diện hiển thị form nhập tương ứng. Multiple Choice: đề câu hỏi, 2–6 lựa chọn A, B, C…, chọn 1 đáp án đúng. True/False/Not Given: nhận định, chọn biến thể TFNG hoặc YNNG, chọn 1 trong 3 đáp án. Điền từ: câu có chỗ trống đánh dấu \_\_\_, giới hạn số từ, danh sách nhiều đáp án được chấp nhận, không phân biệt hoa thường. Câu mới mặc định lấy dạng của câu liền trước. | MUST |
| FR-EXM-03 | Teacher tạo đề Writing Task 2 gồm đề bài và số từ tối thiểu (mặc định 250). | MUST |
| FR-EXM-04 | Đề có 2 trạng thái Nháp / Đã xuất bản; đề được lưu nháp bất kỳ lúc nào. Chỉ xuất bản được khi mọi câu đủ trường bắt buộc và có đáp án; câu nào thiếu được đánh dấu cảnh báo. Đề đã được giao thì bị khóa toàn bộ nội dung ảnh hưởng tới hiển thị và chấm điểm (passage, nhóm câu, câu hỏi, thứ tự câu, đáp án, đề bài và số từ tối thiểu); chỉ tiêu đề còn sửa được. Muốn đổi nội dung thì tạo đề mới. | MUST |
| FR-EXM-05 | Khi đề chưa được giao, Teacher thêm, xóa, đổi thứ tự câu và nhóm câu; số thứ tự câu tự đánh lại liên tục trong toàn đề. | MUST |
| FR-EXM-06 | Hỗ trợ thêm dạng Matching Headings; thêm dạng mới không làm thay đổi các dạng đã có. | SHOULD |
| FR-EXM-07 | Teacher tạo đề Listening gồm 1–4 part. Mỗi part có audio, transcript tùy chọn và các nhóm câu hỏi có hướng dẫn, dùng dạng Multiple Choice và Điền từ. | MUST |
| FR-EXM-08 | Teacher tải audio lên, thấy tiến độ, thời lượng, nghe thử và thay file khi đề chưa giao. File sai loại hoặc quá dung lượng bị từ chối. | MUST |
| FR-EXM-09 | Teacher tạo đề Speaking gồm câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, có xem trước tổng thời gian. | MUST |
| FR-EXM-10 | Hệ thống kiểm tra điều kiện xuất bản và khóa nội dung sau khi giao cho đề Listening và Speaking, như FR-EXM-04. | MUST |
| FR-EXM-11 | Teacher tạo đề Writing gồm Task 1 có hình, Task 2 hoặc cả hai. | MUST |
| FR-EXM-12 | Hỗ trợ dạng Matching Information và Matching Features. | SHOULD |
| FR-EXM-13 | Hỗ trợ dạng Multiple Choice nhiều đáp án, kèm bảng band cho các đề có số câu khác 13 và 40. | SHOULD |
| FR-EXM-14 | Hỗ trợ dạng gắn nhãn bản đồ, sơ đồ trên hình. | SHOULD |

### **3.4 Giao bài (ASG)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-ASG-01 | Teacher giao một đề đã xuất bản cho một lớp, gồm: thời điểm mở, deadline, thời lượng làm bài (phút). | MUST |
| FR-ASG-02 | Ngoài khoảng \[mở, deadline\], hệ thống không cho bắt đầu làm bài; cổng tự đóng khi quá deadline. | MUST |
| FR-ASG-03 | Student thấy danh sách bài được giao với trạng thái: Chưa mở / Đang mở / Đã nộp / Đã chấm / Quá hạn. | MUST |
| FR-ASG-04 | Teacher xem danh sách nộp bài của từng bài được giao: ai đã nộp, nộp lúc nào, điểm, ai chưa nộp. | MUST |
| FR-ASG-05 | Teacher giao đề của cả 4 kỹ năng. Với Listening và Speaking, hệ thống điền sẵn thời lượng tối thiểu, chặn giá trị nhỏ hơn và hiện đúng 5 trạng thái cho Student. | MUST |

### **3.5 Làm bài thi (TAKE)**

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
| FR-TAKE-09 | Khi hết giờ, bài được tự động nộp; nếu thiết bị của học sinh mất kết nối hoặc đã đóng, hệ thống vẫn tự đóng Attempt bằng bản lưu cuối cùng (chi tiết ở NFR-TIME-02). | MUST |
| FR-TAKE-10 | Student đánh dấu "Xem lại" cho từng câu. | MUST |
| FR-TAKE-11 | Phòng thi Listening có thử loa, tải trước audio, câu hỏi theo part, thanh điều hướng câu, đánh dấu xem lại và đồng hồ. | MUST |
| FR-TAKE-12 | Audio phát đúng một lần, không tua, không phát lại. Tải lại trang thì nghe tiếp từ vị trí đã ghi nhận. | MUST |
| FR-TAKE-13 | Trước bài Speaking, Student cấp quyền micro, thu thử, nghe lại và xác nhận thông báo về bản ghi. | MUST |
| FR-TAKE-14 | Phòng thi Speaking hiện từng câu hỏi, đếm thời gian chuẩn bị và trả lời, tự thu và tự sang câu kế. | MUST |
| FR-TAKE-15 | Bản ghi được lưu trên máy, tự gửi và gửi lại khi có mạng. Student thấy trạng thái từng bản ghi và số câu chưa có bản ghi khi nộp bài. | MUST |
| FR-TAKE-16 | Phòng thi Writing cho chuyển qua lại giữa Task 1 và Task 2, mỗi task có bộ đếm từ riêng. | MUST |

### **3.6 Chấm bài và kết quả (GRD)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-GRD-01 | Bài Reading được chấm tự động ngay khi nộp: đếm số câu đúng và quy đổi ra band theo bảng quy đổi ứng với số câu của đề (mục 2.5). | MUST |
| FR-GRD-02 | Màn hình chấm Writing chia đôi: bài làm (kèm số từ) bên trái, form chấm bên phải. | MUST |
| FR-GRD-03 | Form chấm có 4 tiêu chí TR, CC, LR, GRA; mỗi tiêu chí nhận điểm 0–9 bước 0,5 và một ô nhận xét. | MUST |
| FR-GRD-04 | Band tổng = trung bình 4 tiêu chí, làm tròn theo quy tắc IELTS (.25 lên .5; .75 lên số nguyên kế tiếp). | MUST |
| FR-GRD-05 | Teacher lưu nháp hoặc công bố kết quả; Student chỉ thấy điểm Writing sau khi công bố. | MUST |
| FR-GRD-06 | Ngay sau khi nộp bài Reading và hệ thống chấm tự động xong (`CR-11`), chính chủ bài làm xem lại bài Reading với đáp án đúng/sai từng câu; bài chưa nộp (`in_progress`) không được truy cập đáp án. Với câu Multiple Choice, câu trả lời và đáp án hiện bằng nhãn A, B, C kèm nội dung lựa chọn. | MUST |
| FR-GRD-07 | AI gợi ý chấm: Teacher bấm "Gợi ý AI"; hệ thống xử lý mà không chặn thao tác của Teacher, rồi hiển thị band dự kiến cho 4 tiêu chí và danh sách lỗi ngữ pháp/từ vựng kèm trích dẫn. Teacher chấp nhận hoặc sửa, AI không tự công bố điểm. | SHOULD |
| FR-GRD-08 | Bài Listening được chấm tự động khi nộp và quy đổi band theo bảng Listening. | MUST |
| FR-GRD-09 | Sau deadline + 30 giây, Student xem đáp án từng câu, transcript và nghe lại audio. | MUST |
| FR-GRD-10 | Màn hình chấm Speaking chia đôi: câu hỏi và trình phát bên trái, form FC, LR, GRA, P bên phải. | MUST |
| FR-GRD-11 | Teacher lưu nháp hoặc công bố điểm Speaking. Student chỉ thấy điểm, nhận xét và band sau khi công bố. | MUST |
| FR-GRD-12 | Màn hình chấm Writing hiện đề bài và số từ tối thiểu cạnh bài làm. | MUST |
| FR-GRD-13 | Teacher chấm riêng Task 1 và Task 2, hệ thống tính band chung có trọng số. | MUST |
| FR-GRD-14 | Màn xem lại hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích. | SHOULD |

### **3.7 Thống kê (DSH)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-DSH-01 | Trang chủ của Student hiển thị bài sắp đến hạn và buổi học sắp tới. | MUST |
| FR-DSH-02 | Dashboard lớp cho Teacher: tỷ lệ nộp bài và band trung bình của từng bài được giao. | SHOULD |
| FR-DSH-03 | Biểu đồ đường band Reading và Writing theo thời gian của một học sinh, Teacher và chính học sinh đó xem được. | SHOULD |
| FR-DSH-04 | Teacher xuất bảng điểm của lớp ra CSV. | SHOULD |

### **3.8 Thông báo (NTF)**

| Mã | Yêu cầu | Ưu tiên |
| --- | --- | --- |
| FR-NTF-01 | Thông báo trong ứng dụng (biểu tượng chuông) khi có bài mới được giao hoặc bài Writing đã được công bố điểm. | SHOULD |
| FR-NTF-02 | Nhắc hạn trong ứng dụng khi bài được giao còn dưới 24 giờ mà học sinh chưa nộp. | SHOULD |

## **4. Yêu cầu phi chức năng**

Các yêu cầu dưới đây đều đo được; cột "Cách kiểm chứng" là căn cứ viết test và cũng là kịch bản trình diễn khi thuyết trình.

| Mã | Nhóm | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- | --- |
| NFR-REL-01 | Độ tin cậy | Mỗi thay đổi câu trả lời được lưu trên thiết bị của học sinh trong vòng 1 giây và được đồng bộ lên hệ thống chậm nhất 10 giây sau thay đổi. | E2E: trả lời 5 câu; sau 1 giây bản lưu trên thiết bị có đủ 5 câu, sau 10 giây server có đủ 5 câu | MUST |
| NFR-REL-02 | Độ tin cậy | Mất mạng khi đang thi thì vẫn làm bài được; giao diện hiện thanh "Đang offline – bài vẫn được lưu trên máy"; có mạng lại thì tự đồng bộ. Câu trả lời làm khi offline chỉ được tính nếu đồng bộ lên server trước thời điểm kết thúc + 30 giây (NFR-TIME-02); khi đang offline và còn dưới 5 phút, thanh thông báo đổi thành cảnh báo "Cần kết nối lại trước khi hết giờ để bài làm được tính". | E2E giả lập mất mạng | MUST |
| NFR-REL-03 | Độ tin cậy | Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server. Khi khôi phục, nếu bản lưu trên thiết bị và bản đã đồng bộ khác nhau, hệ thống giữ, cho từng câu, bản có thời điểm cập nhật muộn hơn (theo NFR-TIME-01, không theo giờ máy) cùng thời gian còn lại theo giờ server. | Unit test cho logic khôi phục và E2E: trả lời 5 câu, tải lại trang, cả 5 câu và đồng hồ còn nguyên | MUST |
| NFR-TIME-01 | Thời gian | Thời gian làm bài do hệ thống quyết định; thay đổi đồng hồ trên thiết bị của học sinh không làm thay đổi thời gian còn lại hay thời điểm kết thúc. Client không gửi thời gian lên server; thời gian còn lại luôn bằng thời điểm kết thúc trừ giờ server. Thời điểm cập nhật của mỗi câu trả lời do server suy ra từ mốc giờ server cấp khi mở bài cộng thời gian trôi qua theo đồng hồ đơn điệu của trình duyệt, không dùng giờ máy. | Đổi giờ thiết bị, thời gian còn lại không đổi | MUST |
| NFR-TIME-02 | Thời gian | Hệ thống nhận gói câu trả lời đến server trễ tối đa 30 giây sau thời điểm kết thúc (bù độ trễ mạng), nhưng chỉ tính các thay đổi có thời điểm cập nhật (NFR-TIME-01) trước thời điểm kết thúc; giao diện khóa nhập liệu đúng thời điểm kết thúc. Sau mốc thời điểm kết thúc + 30 giây, server từ chối mọi gói mới và tự đóng Attempt bằng bản đã nhận; câu trả lời làm offline chưa đồng bộ trước mốc này không được tính. | Integration test với đồng hồ giả lập | MUST |
| NFR-PERF-01 | Hiệu năng | Các thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) có thời gian phản hồi p95 dưới 500 ms với dữ liệu mẫu 50 học sinh × 20 bài được giao. | Kiểm thử tải | MUST |
| NFR-PERF-02 | Hiệu năng | Gợi ý chấm AI không chặn giao diện: Teacher nhận xác nhận đã tiếp nhận yêu cầu trong vòng 300 ms và thấy trạng thái đang xử lý / thành công / thất bại; quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại ở NFR-SEC-04) thì báo thất bại và cho thử lại. | Integration test với dịch vụ AI giả lập | SHOULD |
| NFR-SEC-01 | Bảo mật | Mật khẩu không bao giờ được lưu hay ghi log ở dạng đọc được (chỉ lưu dạng băm một chiều có salt); phiên đăng nhập hết hạn sau 24 giờ kể từ lúc đăng nhập. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi. | Kiểm tra dữ liệu lưu trữ không chứa mật khẩu dạng rõ | MUST |
| NFR-SEC-02 | Bảo mật | Dữ liệu đề gửi tới Student trong lúc làm bài (`in_progress`) tuyệt đối không chứa đáp án hay trường đúng/sai. Với Reading, đáp án và kết quả đúng/sai từng câu chỉ được trả cho chính chủ bài làm sau khi Attempt đã `submitted` và `graded` (`FR-GRD-06`, `CR-11`). Với Listening, đáp án và transcript chỉ được gửi sau deadline + 30 giây ân hạn (`FR-GRD-09`, `NFR-TIME-02`). | Kiểm tra dữ liệu hệ thống trả về cho Student khi đang làm bài và sau khi nộp | MUST |
| NFR-SEC-03 | Bảo mật | Thông tin bí mật (khóa dịch vụ AI, thông tin truy cập cơ sở dữ liệu, khóa ký phiên đăng nhập) không xuất hiện trong mã nguồn hay kho mã. | Công cụ quét bí mật chạy tự động trên kho mã | MUST |
| NFR-SEC-04 | Bảo mật | Kết quả từ dịch vụ AI được kiểm tra đúng định dạng và miền giá trị (band 0–9, bước 0,5) trước khi hiển thị; kết quả không hợp lệ được tự thử lại tối đa 2 lần rồi báo lỗi. | Unit test với kết quả sai định dạng | SHOULD |
| NFR-USA-01 | Khả dụng | Giao diện thi giống bố cục IELTS on Computer: thanh trên cùng có tên thí sinh và đồng hồ, thanh điều hướng câu ở dưới, font không chân. | Review UI so với ảnh chụp tham chiếu | MUST |
| NFR-MNT-01 | Bảo trì | Phần xử lý nghiệp vụ có độ bao phủ test từ 60% trở lên; mọi thay đổi mã được kiểm thử tự động và có ít nhất 1 người review trước khi hợp nhất. | Báo cáo coverage và lịch sử review | MUST |
| NFR-MNT-02 | Bảo trì | Có tài liệu mô tả giao diện lập trình (API) của hệ thống, luôn khớp với bản đang triển khai. | Đối chiếu tài liệu với bản deploy | MUST |
| NFR-DEP-01 | Triển khai | Ứng dụng truy cập được qua URL công khai; có script tạo dữ liệu demo (1 giáo viên, 2 lớp, 15 học sinh, 3 đề). | Chạy script trên môi trường mới | MUST |
| NFR-PERF-03 | Hiệu năng | Trang làm bài tải xong dưới 2 giây trên mạng 4G. | Công cụ đo hiệu năng trang web | SHOULD |
| NFR-PERF-04 | Hiệu năng | Các màn hình thống kê và dashboard hiển thị dữ liệu dưới 1 giây với dữ liệu mẫu 50 học sinh × 20 bài được giao. | Kiểm thử tải | SHOULD |
| NFR-USA-02 | Khả dụng | Giao diện đạt chuẩn tương phản màu WCAG AA và mọi nút đều có nhãn cho trình đọc màn hình. | Công cụ kiểm tra accessibility | SHOULD |
| NFR-REL-04 | Độ tin cậy | Bản ghi đang thu được lưu trên máy theo từng khúc tối đa 5 giây. Đóng tab hoặc tải lại trang làm mất nhiều nhất 5 giây cuối. | E2E: thu 20 giây, tải lại trang, bản khôi phục dài ít nhất 15 giây. | MUST |
| NFR-REL-05 | Độ tin cậy | Sau khi audio đã tải xong, mất mạng không làm gián đoạn việc nghe và trả lời. | E2E: ngắt mạng giữa part, audio phát tới hết part. | MUST |
| NFR-TIME-03 | Thời gian | Server nhận file bản ghi tối đa 15 phút sau giờ kết thúc, chỉ với bản ghi đã đăng ký trước giờ kết thúc + 30 giây. | Integration với đồng hồ giả lập: file tới phút 14 được nhận, phút 16 bị từ chối. | MUST |
| NFR-SEC-05 | Bảo mật | Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền. | Security test: người ngoài lớp bị từ chối; link hết hạn không mở được. | MUST |
| NFR-SEC-06 | Bảo mật | Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu. | Integration: đổi đuôi file PDF thành MP3 vẫn bị từ chối. | MUST |
| NFR-SEC-07 | Bảo mật | Bản ghi Speaking tự xóa sau 90 ngày kể từ khi công bố điểm. | Integration với đồng hồ giả lập. | SHOULD |
| NFR-USA-03 | Khả dụng | Thu âm chạy trên Chrome, Edge và Firefox bản mới nhất. Trình duyệt không hỗ trợ được báo trước khi bắt đầu lượt làm. | Thử tay với micro thật trên 3 trình duyệt. | MUST |
| NFR-PERF-05 | Hiệu năng | Audio của đề Listening 30 phút tải xong trong 20 giây với mạng 10 Mbps. | Đo với audio 64 kbps, khoảng 14 MB. | SHOULD |

## **5. Use case và tiêu chí nghiệm thu**

Hệ thống có 8 use case chính. Hai use case UC-04 và UC-06 được đặc tả chi tiết vì đây là 2 điểm nhấn kỹ thuật của bài thuyết trình.

### **5.1 Danh sách use case**

| Mã | Use case | Tác nhân | Yêu cầu liên quan |
| --- | --- | --- | --- |
| UC-01 | Đăng ký / đăng nhập | Guest | FR-AUTH-01..04 |
| UC-02 | Quản lý lớp và buổi học | Teacher | FR-CLS-01, 02, 04, 05, 07 |
| UC-03 | Tham gia lớp bằng mã | Student | FR-CLS-03, 06 |
| UC-04 | Soạn đề 4 kỹ năng | Teacher | FR-EXM-01..14 |
| UC-05 | Giao bài cho lớp | Teacher | FR-ASG-01, 02, 04, 05 |
| UC-06 | Làm bài thi | Student | FR-TAKE-01..16, NFR-REL, NFR-TIME |
| UC-07 | Chấm Writing và Speaking theo rubric | Teacher, Dịch vụ AI | FR-GRD-02..05, 07, 10..13 |
| UC-08 | Xem kết quả và đáp án | Student | FR-GRD-01, 06, 08, 09, 14 |

### **5.2 UC-04 – Soạn đề Reading**

**Tiền điều kiện:** Teacher đã đăng nhập.

**Luồng chính:**

1. Teacher chọn "Tạo đề Reading" và nhập tiêu đề đề thi.
1. Teacher thêm passage: nhập tiêu đề và dán nội dung bài đọc.
1. Teacher thêm nhóm câu hỏi và nhập đoạn hướng dẫn.
1. Teacher thêm câu hỏi, chọn dạng câu; hệ thống hiển thị form tương ứng; Teacher nhập nội dung và đáp án.
1. Lặp lại bước 3–4; hệ thống tự đánh số câu liên tục.
1. Teacher bấm Xuất bản; hệ thống kiểm tra đề và chuyển sang trạng thái Đã xuất bản.

**Luồng thay thế:**

- 4a. Teacher đổi dạng của câu đã nhập dữ liệu: hệ thống hỏi xác nhận vì các trường không tương thích với dạng mới sẽ bị xóa.
- 6a. Còn câu thiếu trường bắt buộc hoặc thiếu đáp án: không xuất bản, các câu lỗi được đánh dấu cảnh báo và màn hình cuộn tới câu lỗi đầu tiên.

**Tiêu chí nghiệm thu:**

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

### **5.3 UC-06 – Làm bài thi**

**Tiền điều kiện:** Student thuộc lớp được giao; thời điểm hiện tại nằm trong khoảng \[mở, deadline\]; chưa có Attempt đã nộp.

**Luồng chính:**

1. Student bấm Bắt đầu; hệ thống tạo Attempt và hiển thị đề (không kèm đáp án) cùng thời gian còn lại.
1. Student trả lời; mỗi thay đổi được lưu ngay trên thiết bị và đồng bộ lên hệ thống (NFR-REL-01).
1. Student bấm Nộp bài và xác nhận.
1. Hệ thống chấm tự động phần Reading và hiển thị số điểm.

**Luồng thay thế:**

- 2a. Mất mạng: tiếp tục làm bài, lưu cục bộ, tự đồng bộ khi có mạng lại.
- 2b. Tải lại trang: trước khi tải lại, hệ thống cố gắng đồng bộ bài làm lên server. Khi vào lại đúng Attempt cũ còn hạn thì khôi phục câu trả lời và thời gian còn lại theo giờ server (FR-TAKE-07, NFR-REL-03).
- 3a. Hết giờ: bài được tự động nộp; nếu thiết bị mất kết nối, hệ thống đóng Attempt sau 30 giây ân hạn (NFR-TIME-02).

![vòng đời Attempt · 5 trạng thái](../assets/srs-29-kix-jc58mbovcdeo.png)

vòng đời Attempt · 5 trạng thái

Attempt ở trạng thái Đang làm cho tới khi học sinh nộp hoặc hết giờ; với Reading, Đã nộp chuyển ngay sang Đã chấm.

**Tiêu chí nghiệm thu:**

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

## **6. Mô hình dữ liệu khái niệm**

Mô hình gồm 14 khái niệm nghiệp vụ mà hệ thống cần quản lý và quan hệ giữa chúng. Cách lưu trữ (bảng, kiểu dữ liệu, khóa, chỉ mục) thuộc tài liệu thiết kế.

| Khái niệm | Thông tin chính | Quan hệ / ràng buộc |
| --- | --- | --- |
| Người dùng (User) | Họ tên, email, vai trò | Một Teacher sở hữu nhiều lớp |
| Lớp (Class) | Tên, mô tả, band mục tiêu, mã tham gia, trạng thái lưu trữ | Nhiều–nhiều với Student qua Ghi danh |
| Ghi danh (Enrollment) | Lớp, học sinh, thời điểm tham gia |  |
| Buổi học (ClassSession) | Ngày, giờ bắt đầu, giờ kết thúc, link phòng học | Thuộc một lớp |
| Nhận xét buổi học (SessionNote) | Buổi học, học sinh, nội dung | SHOULD (FR-CLS-07) |
| Đề thi (Exam) | Tiêu đề, kỹ năng (Reading / Writing / Listening / Speaking), trạng thái; với Writing: đề bài và số từ tối thiểu của từng task | Reading gồm 1–3 passage; Listening 1–4 part; Speaking 1–3 part; Writing 1–2 task |
| Passage | Thứ tự, tiêu đề, nội dung | Gồm nhiều nhóm câu |
| Nhóm câu (QuestionGroup) | Thứ tự, đoạn hướng dẫn | Gồm nhiều câu hỏi |
| Câu hỏi (Question) | Số thứ tự, dạng câu, nội dung và đáp án theo dạng câu | Thêm dạng câu mới không làm thay đổi các dạng đã có |
| Bài được giao (Assignment) | Đề thi, lớp, thời điểm mở, deadline, thời lượng | Có nhiều Attempt |
| Lượt làm bài (Attempt) | Thời điểm bắt đầu, kết thúc, nộp; trạng thái; câu trả lời và thời điểm cập nhật cuối; điểm thô, band | Mỗi học sinh có tối đa 1 Attempt cho mỗi bài được giao |
| Kết quả chấm Writing (WritingGrade) | Điểm 4 tiêu chí của từng task (TA hoặc TR, CC, LR, GRA), band, nhận xét, gợi ý AI (nếu có), trạng thái nháp / công bố, người chấm | Mỗi task có một kết quả chấm; band chung tính theo trọng số 1 : 2 |
| Kết quả chấm Speaking (SpeakingGrade) | Điểm FC, LR, GRA, P, band, nhận xét, trạng thái nháp / công bố, người chấm | Mỗi Attempt Speaking có một kết quả chấm |
| File phương tiện (MediaFile) | Loại (audio đề, hình đề, bản ghi), chủ sở hữu, dung lượng, thời lượng, trạng thái | Thuộc một đề hoặc một câu trả lời Speaking; không công khai |

Thông tin của câu hỏi theo từng dạng câu MUST:

- **Multiple Choice:** nội dung gồm đề câu hỏi và 2–6 lựa chọn; đáp án là 1 lựa chọn đúng.
- **True/False/Not Given:** nội dung gồm nhận định và biến thể (TFNG hoặc YNNG); đáp án là 1 trong 3 giá trị.
- **Điền từ:** nội dung gồm câu có chỗ trống và giới hạn số từ; đáp án là danh sách các cách điền được chấp nhận, không phân biệt hoa thường.

## **7. Phạm vi, ưu tiên và kịch bản demo**

### **7.1 Ma trận ưu tiên**

| Module | MUST | SHOULD | Sprint |
| --- | --- | --- | --- |
| AUTH – Xác thực | 3 | 0 | S1 |
| CLS – Lớp học | 6 | 1 | S1 |
| EXM – Soạn đề | 10 | 4 | S1, S3M |
| ASG – Giao bài | 5 | 0 | S1, S3M |
| TAKE – Làm bài | 16 | 0 | S2, S3M |
| GRD – Chấm bài | 12 | 2 | S2, S3M |
| DSH – Thống kê | 1 | 3 | S2 |
| NTF – Thông báo | 0 | 2 | – |
| Tổng | 53 | 12 |  |

### **7.2 Ngoài phạm vi**

Theo CR-10, IELTS Listening, IELTS Speaking, đề Writing Task 1 có hình và dạng câu Matching Information (SHOULD) đã được đưa vào phạm vi Sprint 3 (mới). Các mục sau vẫn ngoài phạm vi và sẽ được trình bày ở slide "Hướng phát triển".

- **COULD:** AI Parser tách đề tự động từ văn bản thô, highlight và ghi chú trên passage, module học từ vựng (flashcard lặp lại ngắt quãng, quiz, sổ từ cá nhân), sửa hồ sơ và đổi mật khẩu, nhận xét inline kiểu Google Docs, đề thi thử gộp 4 kỹ năng, AI chấm Speaking.
- **WON'T:** Digital SAT (Desmos, Reference Sheet, SPR), nói trực tiếp với giám khảo, phòng thi trên điện thoại, vai trò Phụ huynh, multi-tenant đầy đủ, radar chart phân loại lỗi, thanh toán, email/Zalo notification, ứng dụng di động.

### **7.3 Kịch bản demo (khoảng 7 phút)**

1. Giáo viên soạn đề Reading: dán passage, thêm câu thuộc 3 dạng (form thay đổi theo dạng câu), thử xuất bản khi còn thiếu đáp án và bị chặn, bổ sung rồi xuất bản (UC-04).
1. Giao đề Reading và đề Writing cho lớp, kèm deadline (UC-05).
1. Học sinh làm bài trên giao diện chia đôi, sau đó tắt wifi rồi tải lại trang (hoặc trả lời tiếp ở chế độ offline, bật lại wifi và tải lại): hệ thống cố đồng bộ trước khi tải lại, bài làm và đồng hồ theo server vẫn được khôi phục nguyên vẹn (UC-06, NFR-REL).
1. Học sinh nộp bài, nhận ngay band Reading (UC-08).
1. Giáo viên mở bài Writing, chấm 4 tiêu chí rồi công bố (UC-07). Nếu FR-GRD-07 (SHOULD) đã hoàn thành: bấm Gợi ý AI và chỉnh điểm GRA trước khi công bố.
1. Giáo viên xem danh sách nộp bài (UC-05). Nếu FR-DSH-02 (SHOULD) đã hoàn thành: mở thêm dashboard lớp với tỷ lệ nộp bài và band trung bình.
1. Mở GitHub: board Scrum, Pull Request có review, kết quả kiểm thử tự động, báo cáo coverage và tài liệu API.

Chuẩn bị sẵn video quay màn hình toàn bộ kịch bản và 2 đề soạn sẵn, phòng khi mạng hoặc dịch vụ AI lỗi trong buổi thuyết trình.
