# Stakeholder Analysis – Nền tảng luyện thi IELTS

## 1. Mục đích & Phạm vi Phân tích

Tài liệu này xác định, phân loại và đánh giá toàn bộ các cá nhân, nhóm người dùng, bên đánh giá học thuật và hệ thống bên ngoài có liên quan đến quá trình phát triển, vận hành và nghiệm thu phiên bản MVP của **Nền tảng luyện thi IELTS**. Kết quả phân tích là cơ sở để quản lý kỳ vọng, phân công trách nhiệm (RACI) và xử lý rủi ro giao tiếp xuyên suốt 2 Sprint thực thi (23/11 – 25/12/2026).

## 2. Danh sách Các bên liên quan (Stakeholder Register)

| Mã | Bên liên quan | Nhóm | Vai trò / Mô tả | Quyền lực | Quan tâm |
| --- | --- | --- | --- | --- | --- |
| **SH-01** | **Giáo viên IELTS** | Người dùng cuối & Khách hàng | Người trực tiếp tạo lớp, soạn đề, giao bài, chấm Writing theo rubric và là đối tượng trả phí khi thương mại hóa (B2B SaaS). | Cao | Cao |
| **SH-02** | **Học sinh luyện thi IELTS** *(Student)* | Người dùng cuối | Người tham gia lớp bằng mã 6 ký tự, xem lịch học, làm bài trên phòng thi mô phỏng IELTS on Computer và xem kết quả. | Trung bình | Cao |
| **SH-03** | **Giảng viên hướng dẫn học phần SE** | Học thuật / Đánh giá | Người thẩm định tài liệu (SRS, Kế hoạch), phê duyệt điều chỉnh phạm vi lớn (như hạ mức ưu tiên khi trễ đường găng) và đánh giá buổi bảo vệ ngày 25/12/2026. | Cao | Cao |
| **SH-04** | **Vũ** *(Team Lead, Product Owner, UI/UX, Frontend phòng thi)* | Nội bộ – Nhóm 11 | Quản lý phạm vi/yêu cầu, phê duyệt spec.md, quản lý change-request, thiết kế UI/UX, phát triển phòng thi (dữ liệu giả & tích hợp), trang chủ học sinh, video demo & slide. | Cao | Cao |
| **SH-05** | **Quang** *(Backend Lead / Tech Lead)* | Nội bộ – Nhóm 11 | Thiết kế kiến trúc & hợp đồng API, phê duyệt plan.md, phát triển xử lý nghiệp vụ cốt lõi (AUTH, CLS, EXM, ASG, TAKE server-side, GRD) và tích hợp Dịch vụ AI (SHOULD). | Cao | Cao |
| **SH-06** | **Khánh** *(Fullstack & DevOps)* | Nội bộ – Nhóm 11 | Dựng kho mã, CI/CD (lint, test, quét bí mật), môi trường staging & URL công khai; đồng phát triển AUTH, CLS, EXM, ASG, giao diện giáo viên GRD, dữ liệu demo & tài liệu. | Trung bình | Cao |
| **SH-07** | **Quân** *(Scrum Master, QA, Thiết kế dữ liệu)* | Nội bộ – Nhóm 11 | Thiết kế ERD (12 khái niệm), điều phối Scrum (planning, daily, review, retro, burndown, sổ rủi ro), viết & chạy Unit/Integration/E2E/Load/Security test, điều phối UAT. | Trung bình | Cao |
| **SH-08** | **Chủ trung tâm Anh ngữ nhỏ** *(Sau MVP)* | Kinh doanh / Khách hàng mở rộng | Đơn vị quản lý nhiều giáo viên/lớp học; quan tâm khả năng mở rộng multi-tenant và xuất bảng điểm CSV báo cáo phụ huynh. | Thấp *(MVP)* / Cao *(Sau MVP)* | Trung bình |
| **SH-09** | **Phụ huynh học sinh** *(Gián tiếp)* | Gián tiếp (Ngoài phạm vi MVP) | Không có tài khoản riêng trong MVP (WON'T); tiếp nhận kết quả học tập gián tiếp qua file CSV hoặc trao đổi từ giáo viên. | Thấp | Thấp |
| **SH-10** | **Nhà cung cấp Dịch vụ AI (LLM API)** | Hệ thống ngoài | Cung cấp gợi ý chấm Writing (FR-GRD-07, SHOULD) với ngân sách trần dưới 10 USD; hệ thống không phụ thuộc cứng vào bên này cho các luồng MUST. | Thấp | Thấp |
| **SH-11** | **Nhà cung cấp Hạ tầng & DB miễn phí** | Hệ thống ngoài | Cung cấp dịch vụ hosting, cơ sở dữ liệu và URL công khai cho môi trường staging/demo (NFR-DEP-01); ảnh hưởng trực tiếp tới rủi ro hiệu năng/uptime buổi bảo vệ (R5). | Trung bình | Thấp |
| **SH-12** | **Nền tảng họp trực tuyến (Google Meet / Zoom)** | Hệ thống ngoài | Chỉ tương tác gián tiếp thông qua URL phòng học do giáo viên dán thủ công vào lịch buổi học (FR-CLS-05); không tích hợp API. | Thấp | Thấp |

## 3. Viewpoint Analysis (Phân tích Góc nhìn Các bên liên quan)

Phân tích góc nhìn (Viewpoint-Oriented Analysis) giúp hệ thống hóa các yêu cầu chức năng, phi chức năng và ràng buộc nghiệp vụ từ từng góc nhìn trực tiếp, gián tiếp và miền nghiệp vụ, đồng thời nhận diện sớm các xung đột giữa các bên để dung hòa trong phạm vi MVP.

### 3.1 Phân loại & Ma trận Góc nhìn (Viewpoint Matrix)

| **Mã VP** | **Tên góc nhìn** | **Loại góc nhìn** | **Trọng tâm quan tâm (Concerns)** | **Dịch vụ / Dữ liệu yêu cầu** |
| --- | --- | --- | --- | --- |
| VP-01 | Giáo viên IELTS (Teacher) | Tương tác trực tiếp (Interactor) | Gom quy trình quản lý lớp, soạn đề và chấm bài về một nơi; chống xuất bản đề thiếu đáp án; kiểm soát deadline; chấm Writing nhanh đúng 4 tiêu chí. | Tạo lớp & mã 6 ký tự; lịch buổi học kèm link Meet/Zoom; soạn đề theo dạng câu; giao bài; màn hình chấm Writing chia đôi + gợi ý AI. |
| VP-02 | Học sinh IELTS (Student) | Tương tác trực tiếp (Interactor) | Phòng thi giống IELTS on Computer; không mất bài khi mất mạng; xem lịch học thuận tiện; biết điểm Reading ngay và xem đáp án sau deadline + 30 giây ân hạn. | Tham gia lớp bằng mã; trang chủ bài sắp hạn & lịch học; phòng thi chia đôi, tự lưu & chế độ offline; xem điểm & nhận xét. |
| VP-03 | Dịch vụ AI (LLM API) | Hệ thống ngoài (Interactor) | Trả kết quả gợi ý chấm Writing đúng cấu trúc JSON/thang điểm 0–9 bước 0,5; không làm treo luồng chấm tay của giáo viên; giữ chi phí < 10 USD. | Nhận đề bài & bài làm Writing Task 2; trả band dự kiến 4 tiêu chí (TR, CC, LR, GRA) kèm danh sách lỗi và trích dẫn. |
| VP-04 | Giảng viên học phần SE | Gián tiếp / Đánh giá (Indirect) | Minh chứng quy trình Scrum thật (backlog, burndown, PR review); truy vết đầy đủ từ FR đến code và test; demo 7 bước chạy ổn định trên URL công khai. | Tài liệu SRS/FRD/Kế hoạch, board Scrum, lịch sử PR, báo cáo coverage ≥ 60%, kịch bản demo \~7 phút và video dự phòng. |
| VP-05 | Nhóm phát triển & QA (Nhóm 11) | Gián tiếp / Thực thi (Indirect) | Khả thi trong 5 tuần (đường găng 25 ngày); chốt hợp đồng API sớm; tránh phình phạm vi; bảo vệ bí mật hệ thống và hiệu năng tải mẫu. | Baseline 35 FR MUST, tài liệu ERD 12 thực thể & API contract, pipeline CI/CD tự động, script seed dữ liệu demo. |
| VP-06 | Chủ trung tâm nhỏ (Sau MVP) | Gián tiếp / Kinh doanh (Indirect) | Theo dõi tỷ lệ nộp bài và tiến độ lớp; xuất bảng điểm CSV gửi phụ huynh; khả năng mở rộng nhiều giáo viên/trung tâm sau MVP. | Dashboard tổng hợp lớp, xuất CSV (SHOULD), cấu trúc dữ liệu sẵn sàng multi-tenant. |
| VP-07 | Chuẩn thi & Đánh giá IELTS | Miền nghiệp vụ (Domain) | Đảm bảo tính công bằng và chuẩn mực thi cử: đúng bố cục IELTS on Computer, chống gian lận đồng hồ, không lộ đáp án trước deadline, làm tròn band chuẩn. | Đồng hồ theo giờ server + ân hạn 30s; ẩn đáp án trước deadline; làm tròn band (.25 → .5, .75 → +1.0); màn hình máy tính ≥ 1280 × 720. |

### 3.2 Phân tích Xung đột giữa các Góc nhìn & Phương án Dung hòa

| **Xung đột góc nhìn** | **Các bên đối lập** | **Phương án dung hòa trong MVP** |
| --- | --- | --- |
| Độ rộng tính năng vs Thời gian thực thi | VP-01 (Giáo viên) & VP-06 (Trung tâm) vs VP-05 (Nhóm 11) | Áp dụng MoSCoW và cắt phạm vi (CR-01..04): giữ 35 FR MUST cho Reading & Writing Task 2 trong baseline; đẩy 8 FR SHOULD sang tùy chọn cuối Sprint 2; dời Digital SAT, Listening/Speaking, AI Parser và Từ vựng sang sau MVP. |
| Xem kết quả tức thì vs Công bằng thi cử | VP-02 (Học sinh) vs VP-01 (Giáo viên) & VP-07 (Chuẩn IELTS) | Reading tự chấm và trả số câu đúng/band ngay khi nộp, nhưng ẩn đáp án chi tiết đến sau deadline + 30 giây ân hạn (FR-GRD-06, NFR-SEC-02); Writing chỉ hiển thị điểm sau khi giáo viên bấm Công bố (FR-GRD-05). |
| Chấm tự động bằng AI vs Độ tin cậy & Chi phí | VP-01 (Giáo viên) vs VP-07 (Chuẩn IELTS) & VP-05 (Nhóm 11) | Định vị AI là công cụ gợi ý chạy nền (FR-GRD-07, SHOULD), kiểm tra chặt định dạng đầu ra (NFR-SEC-04), tuyệt đối không tự công bố điểm; giữ ngân sách < 10 USD bằng cách mock AI trong kiểm thử tự động. |
| Linh hoạt thiết bị/mạng vs Chuẩn thi máy & Chống gian lận | VP-02 (Học sinh) vs VP-07 (Chuẩn IELTS) | Cố định trải nghiệm phòng thi máy tính ≥ 1280 × 720 (NFR-USA-01), thời gian do server quyết định chống đổi giờ máy (NFR-TIME-01), nhưng hỗ trợ tự lưu cục bộ ≤ 1 giây, làm tiếp khi offline và ân hạn 30 giây bù độ trễ mạng (NFR-REL-01, 02; NFR-TIME-02). |

## 4. Phân tích Kỳ vọng, Điểm đau & Giải pháp đáp ứng

| Bên liên quan | Điểm đau (Pain Points) hiện tại | Kỳ vọng đối với hệ thống MVP |
| --- | --- | --- |
| **Giáo viên IELTS** (SH-01) | Vận hành rời rạc qua 4 công cụ (Zalo, Google Forms, Google Docs, Google Meet); tốn công nhắc deadline, thu bài và chấm Writing thủ công không có form tiêu chí. | • Gom quản lý lớp, giao bài, thu bài và chấm điểm về một nơi. • Soạn đề dễ theo dạng câu, không lọt đề thiếu đáp án. • Chấm Writing nhanh theo đúng 4 tiêu chí TR, CC, LR, GRA. |
| **Học sinh IELTS** (SH-02) | Làm bài trên Google Forms không giống thi máy thật, dễ mất bài khi rớt mạng, không tự quản lý được các câu cần xem lại. | • Phòng thi giống thi thật (chia đôi màn hình, thanh điều hướng câu, bộ đếm từ). • Mất mạng không mất bài làm; biết band Reading ngay khi nộp. |
| **Giảng viên học phần SE** (SH-03) | Khó đánh giá đóng góp thực chất nếu thiếu minh chứng quy trình Scrum, truy vết yêu cầu và kiểm thử. | • Có quy trình Scrum thật (2 sprint, backlog, burndown, biên bản họp, PR có review). • Sản phẩm chạy trên URL công khai, demo 7 bước trơn tru trong \~7 phút. |
| **Nhóm phát triển – Nhóm 11** (SH-04..07) | Thời gian gấp (5 tuần thực thi, đường găng 25 ngày làm việc), trùng lịch thi môn khác tháng 12, chưa có nhiều kinh nghiệm web. | • Phạm vi rõ ràng, không bị phình tính năng giữa chừng. • Hợp đồng API thống nhất sớm để frontend/backend không phải chờ nhau. |
