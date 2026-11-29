# **Product Description – Nền tảng luyện thi IELTS ·**

## **1.1 Product overview & purpose**

Sản phẩm là một ứng dụng web giúp giáo viên IELTS và các lớp luyện thi nhỏ soạn đề, giao bài có deadline, cho học sinh làm bài trên giao diện mô phỏng IELTS on Computer và chấm Writing theo rubric 4 tiêu chí. Phạm vi MVP là IELTS Reading và Writing Task 2

**Vấn đề.**

- Lớp IELTS nhỏ hiện vận hành bằng Zalo, Google Forms, Google Docs và Google Meet.
- Giao đề, thu bài, chấm và theo dõi tiến độ nằm ở bốn nơi khác nhau.
- Học sinh làm bài trên Google Forms, không giống giao diện thi máy thật, và có thể mất bài khi rớt mạng.
- Giáo viên chấm Writing trên Google Docs, không có form theo tiêu chí TR, CC, LR, GRA.

**Người dùng.**

| Vai trò | Họ là ai | Việc chính trên hệ thống |
| --- | --- | --- |
| Teacher | Giáo viên độc lập hoặc giáo viên của trung tâm nhỏ, người trả tiền khi thương mại hóa | Tạo lớp, soạn đề, giao bài, chấm Writing, xem kết quả |
| Student | Học sinh luyện thi IELTS, tham gia lớp bằng mã 6 ký tự | Làm bài được giao, xem điểm và nhận xét |

**Giá trị cốt lõi.**

•      **Một nơi cho cả vòng giao – làm – chấm.** Giáo viên không phải chuyển giữa Zalo, Forms và Docs.

•      **Phòng thi giống thi thật.** Màn hình chia đôi passage/câu hỏi, thanh điều hướng câu và đồng hồ giống bố cục IELTS on Computer.

•      **Không mất bài, không gian lận giờ.** Bài làm tự lưu trên máy và đồng bộ lên server; thời gian do server quyết định.

•      **Chấm Writing nhanh và đúng chuẩn.** Form chấm theo 4 tiêu chí IELTS, band tổng tự làm tròn theo quy tắc IELTS

## **1.2 Major features – P0 (MVP core)**

### **P0-1. Tài khoản và lớp học (AUTH, CLS)**

Giáo viên và học sinh đăng ký bằng email, chọn vai trò. Giáo viên tạo lớp, chia sẻ mã tham gia 6 ký tự và lên lịch buổi học kèm link Google Meet/Zoom dán tay. Học sinh nhập mã để vào lớp và xem lịch các buổi sắp tới.

•      Server kiểm tra vai trò và quyền sở hữu cho mọi truy cập dữ liệu, không chỉ ẩn nút trên giao diện.

### **P0-2. Soạn đề Reading và Writing (EXM)**

Giáo viên tạo đề Reading 1–3 passage, chia thành các nhóm câu có đoạn hướng dẫn. Mỗi câu chọn một trong 3 dạng: Multiple Choice, True/False/Not Given (kèm Yes/No/Not Given), Điền từ có giới hạn số từ. Đề Writing Task 2 gồm đề bài và số từ tối thiểu (mặc định 250).

•      Đề có trạng thái Nháp / Đã xuất bản; chỉ xuất bản được khi mọi câu đã có đáp án. Đề đã giao cho lớp thì bị khóa nội dung và đáp án.

### **P0-3. Giao bài có deadline (ASG)**

Giáo viên giao một đề đã xuất bản cho lớp, kèm thời điểm mở, deadline và thời lượng làm bài. Ngoài khoảng \[mở, deadline\], cổng làm bài đóng. Giáo viên xem ai đã nộp, nộp lúc nào và ai chưa nộp.

### **P0-4. Phòng thi mô phỏng IELTS on Computer (TAKE)**

Đây là tính năng khó nhất và là điểm khác biệt chính. Phòng thi Reading chia đôi màn hình: passage bên trái, câu hỏi bên phải, kéo được thanh chia. Phòng thi Writing có ô soạn thảo với bộ đếm từ thời gian thực. Thanh điều hướng câu ở chân trang cho phép đánh dấu xem lại.

•      **Tự lưu và làm bài khi mất mạng:** mỗi thay đổi lưu trên máy trong 1 giây và đồng bộ lên server chậm nhất sau 10 giây. Mất mạng vẫn làm bài được. Trước khi tải lại trang, hệ thống cố gắng đồng bộ bài làm lên server. Khi tải lại trang hoặc mở bài trên máy khác còn hạn thì khôi phục câu trả lời (ưu tiên bản cập nhật sau cùng) và thời gian còn lại theo server.

•      **Thời gian do server quyết định:** đổi giờ trên máy học sinh không đổi thời gian còn lại. Hết giờ thì bài tự nộp; server nhận bài trễ tối đa 30 giây để bù độ trễ mạng.

### **P0-5. Chấm bài và kết quả (GRD, DSH-01)**

Bài Reading được chấm tự động ngay khi nộp và quy đổi ra band. Bài Writing được chấm trên màn hình chia đôi: bài làm bên trái, form 4 tiêu chí TR, CC, LR, GRA bên phải, mỗi tiêu chí 0–9 bước 0,5 kèm nhận xét. Band tổng làm tròn theo quy tắc IELTS. Giáo viên công bố kết quả thì học sinh mới thấy điểm Writing.

•      Dữ liệu đề gửi cho học sinh không chứa đáp án; đáp án chỉ hiện sau deadline + 30 giây ân hạn.

•      Trang chủ học sinh hiển thị bài sắp đến hạn và buổi học sắp tới.

## **1.3 Major features – P1**

P1 là các tính năng SHOULD: nhóm chỉ bắt đầu khi mọi P0 của module liên quan đã đạt Definition of Done và Sprint 1 đạt 100% kế hoạch, và phải xong trước mốc chốt tính năng 18/12/2026. Thứ tự dưới đây là thứ tự ưu tiên khi còn dư năng lực.

| \# | Tính năng | Nội dung | Vì sao đáng làm |
| --- | --- | --- | --- |
| P1-1 | AI gợi ý chấm Writing (GRD-07) | Giáo viên bấm "Gợi ý AI", hệ thống xử lý nền rồi hiện band dự kiến cho 4 tiêu chí và danh sách lỗi ngữ pháp, từ vựng kèm trích dẫn. Giáo viên chấp nhận hoặc sửa; AI không tự công bố điểm. | Rút ngắn thời gian chấm, là lý do chính để giáo viên trả tiền |
| P1-2 | Dashboard lớp (DSH-02) | Tỷ lệ nộp bài và band trung bình của từng bài được giao, hiển thị dưới 1 giây | Giáo viên thấy ngay học sinh nào tụt lại |
| P1-3 | Xuất bảng điểm CSV (DSH-04) | Xuất điểm cả lớp ra file CSV | Trung tâm vẫn báo cáo cho phụ huynh bằng Excel |
| P1-4 | Thông báo trong ứng dụng (NTF-01, 02) | Chuông thông báo khi có bài mới hoặc bài Writing đã được công bố điểm; nhắc hạn khi còn dưới 24 giờ mà chưa nộp | Tăng tỷ lệ nộp bài đúng hạn |
| P1-5 | Nhận xét sau buổi học (CLS-07) | Sau mỗi buổi, giáo viên viết nhận xét riêng cho từng học sinh | Thay thế tin nhắn Zalo sau buổi học |
| P1-6 | Dạng câu Matching Headings (EXM-06) | Thêm dạng câu thứ 4 cho đề Reading | Dạng câu phổ biến trong đề IELTS thật |
| P1-7 | Biểu đồ tiến bộ (DSH-03) | Biểu đồ đường band Reading và Writing theo thời gian của từng học sinh | Học sinh thấy mình tiến bộ, giảm bỏ học |

Mục tiêu tối thiểu là 2/8 yêu cầu SHOULD, ưu tiên P1-1 và P1-2 vì cả hai có trong kịch bản demo.

## **1.4 Stretch goals – P2**

P2 chỉ làm nếu P0 và các P1 ưu tiên đã xong sớm; nếu không, chúng là lộ trình ngay sau MVP. Cả ba đều nằm trong bản pitch và bị dời lại khi cắt phạm vi (mục 2.2).

### **P2-1. AI Smart Parser**

Giáo viên dán văn bản thô hoặc tải file .docx; LLM tách passage, nhóm câu, dạng câu và đáp án thành đề nháp. Giáo viên xem lại trên màn hình soạn đề của P0-2 rồi xuất bản. Việc xử lý chạy nền, và kết quả được kiểm tra định dạng trước khi lưu.

### **P2-2. Highlight và ghi chú trên passage**

Học sinh bôi đen văn bản trong passage để highlight hoặc ghi chú, giống công cụ của IELTS on Computer. Highlight được tự lưu cùng bài làm.

### **P2-3. Sổ từ vựng và flashcard**

Học sinh lưu từ mới khi làm bài vào sổ từ vựng cá nhân, rồi ôn dạng flashcard. Giáo viên có thể giao quiz từ vựng cho lớp.
