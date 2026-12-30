# Non-Functional Requirements – Nền tảng luyện thi IELTS

## 1. Giới thiệu

Tài liệu này đặc tả 26 yêu cầu phi chức năng (NFR): 19 MUST và 7 SHOULD, chia thành 7 nhóm. Baseline MVP có 18 NFR (13 MUST, 5 SHOULD) theo SRS mục 4; Sprint 3 (mới) thêm 8 NFR (6 MUST, 2 SHOULD) theo CR-10. Mọi NFR đều đo được; cột "Cách kiểm chứng" là căn cứ viết test và cũng là kịch bản trình diễn khi thuyết trình. Các NFR làm thay đổi hành vi của từng tính năng được nêu lại trong FRD mục 9.

### 1.1 Quy ước

- Mã yêu cầu NFR-- giữ nguyên theo SRS, dùng để truy vết sang FR, issue GitHub và test case.
- MUST: phải đạt trên bản phát hành; 13/13 NFR MUST của baseline MVP là một điều kiện trong Definition of Done của tuần phát hành; 6 NFR MUST mới thuộc Definition of Done của Sprint 3 (mới). SHOULD: chỉ kiểm chứng khi FR liên quan được kéo vào sprint.
- Dữ liệu mẫu cho các phép đo hiệu năng: 50 học sinh × 20 bài được giao.

### 1.2 Môi trường vận hành và ràng buộc

- Trình duyệt Chrome, Edge, Firefox bản mới nhất; Safari "best effort". Phòng thi chỉ hỗ trợ máy tính, màn hình từ 1280 × 720.
- Ứng dụng truy cập được qua URL công khai và chạy được trên máy cá nhân để phát triển, kiểm thử.
- NFR-PERF-01 áp dụng cho API, không tính thời gian tải file âm thanh và hình.
- NFR-SEC-07 xếp SHOULD vì bản ghi đầu tiên chỉ hết hạn sau ít nhất 90 ngày; T-081 phải xong trước mốc đó.
- Kho file dùng Supabase Free: 1 GB lưu trữ và 5 GB băng thông mỗi tháng ([bảng giá](https://supabase.com/pricing)), đủ chạy thử một hoặc hai lớp.
- Chỉ dùng hạ tầng miễn phí; ngân sách dịch vụ AI dưới 10 USD cho toàn dự án.
- Chỉ có một trung tâm (single-tenant); dữ liệu được tổ chức để có thể mở rộng thành nhiều trung tâm sau này.
- Khi dịch vụ AI không khả dụng, mọi chức năng MUST vẫn hoạt động và giáo viên chấm Writing thủ công.

## 2. Độ tin cậy (REL)

Học sinh không mất câu trả lời khi mất mạng hoặc tải lại trang giữa giờ thi. Đây là điểm nhấn kỹ thuật của phòng thi (UC-06).

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-REL-01 | Mỗi thay đổi câu trả lời được lưu trên thiết bị của học sinh trong vòng 1 giây và được đồng bộ lên hệ thống chậm nhất 10 giây sau thay đổi. | E2E: trả lời 5 câu; sau 1 giây bản lưu trên thiết bị có đủ 5 câu, sau 10 giây server có đủ 5 câu. | MUST |
| NFR-REL-02 | Mất mạng khi đang thi thì vẫn làm bài được; giao diện hiện thanh "Đang offline – bài vẫn được lưu trên máy"; có mạng lại thì tự đồng bộ. Câu trả lời làm khi offline chỉ được tính nếu đồng bộ lên server trước thời điểm kết thúc + 30 giây (NFR-TIME-02); khi đang offline và còn dưới 5 phút, thanh thông báo đổi thành cảnh báo "Cần kết nối lại trước khi hết giờ để bài làm được tính". | E2E giả lập mất mạng: trả lời thêm câu 6 đến 10 khi offline; trong vòng 10 giây sau khi có mạng, server có đủ các câu đó. | MUST |
| NFR-REL-03 | Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server; khi khôi phục, nếu bản lưu trên thiết bị và bản đã đồng bộ khác nhau, hệ thống giữ, cho từng câu, bản có thời điểm cập nhật muộn hơn (theo NFR-TIME-01, không theo giờ máy) cùng thời gian còn lại theo giờ server. | Unit test cho logic khôi phục và E2E: trả lời 5 câu, tải lại trang, cả 5 câu và đồng hồ còn nguyên (lệch ≤ 2 giây). | MUST |
| NFR-REL-04 | Bản ghi đang thu được lưu trên máy theo từng khúc tối đa 5 giây. Đóng tab hoặc tải lại trang làm mất nhiều nhất 5 giây cuối. | E2E: thu 20 giây, tải lại trang, bản khôi phục dài ít nhất 15 giây. | MUST |
| NFR-REL-05 | Sau khi audio đã tải xong, mất mạng không làm gián đoạn việc nghe và trả lời. | E2E: ngắt mạng giữa part, audio phát tới hết part. | MUST |

## 3. Thời gian làm bài (TIME)

Thời gian làm bài do server quyết định, để học sinh không gian lận bằng cách đổi giờ máy và không mất bài khi rớt mạng đúng lúc hết giờ.

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-TIME-01 | Thời gian làm bài do hệ thống quyết định; thay đổi đồng hồ trên thiết bị của học sinh không làm thay đổi thời gian còn lại hay thời điểm kết thúc. Client không gửi thời gian lên server; thời gian còn lại luôn bằng thời điểm kết thúc trừ giờ server. Thời điểm cập nhật của mỗi câu trả lời do server suy ra từ mốc giờ server cấp khi mở bài cộng thời gian trôi qua theo đồng hồ đơn điệu của trình duyệt, không dùng giờ máy. | Attempt kết thúc lúc 10:40 theo giờ hệ thống; chỉnh giờ máy lùi 30 phút và nộp lúc 10:41: các câu trả lời đổi sau 10:40 bị từ chối. | MUST |
| NFR-TIME-02 | Hệ thống nhận gói câu trả lời đến server trễ tối đa 30 giây sau thời điểm kết thúc (bù độ trễ mạng), nhưng chỉ tính các thay đổi có thời điểm cập nhật (NFR-TIME-01) trước thời điểm kết thúc; giao diện khóa nhập liệu đúng thời điểm kết thúc. Sau mốc thời điểm kết thúc + 30 giây, server từ chối mọi gói mới và tự đóng Attempt bằng bản đã nhận; câu trả lời làm offline chưa đồng bộ trước mốc này không được tính. | Integration test với đồng hồ giả lập: bản đồng bộ cuối lúc 10:35, sau đó học sinh không thay đổi câu trả lời và đóng trình duyệt lúc 10:36; lúc 10:40:30 Attempt được đóng bằng bản lúc 10:35. Gói đến server lúc 10:40:20 thì thay đổi lúc 10:39:50 được tính, thay đổi lúc 10:40:10 bị từ chối; gói đến lúc 10:40:31 bị từ chối toàn bộ. | MUST |
| NFR-TIME-03 | Server nhận file bản ghi tối đa 15 phút sau giờ kết thúc, chỉ với bản ghi đã đăng ký trước giờ kết thúc + 30 giây. | Integration với đồng hồ giả lập: file tới phút 14 được nhận, phút 16 bị từ chối. | MUST |

## 4. Hiệu năng (PERF)

Các ngưỡng được đo trên dữ liệu mẫu 50 học sinh × 20 bài được giao. Tác vụ gọi dịch vụ AI chạy nền để không chặn thao tác của giáo viên.

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-PERF-01 | Các thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) có thời gian phản hồi p95 dưới 500 ms. | Kiểm thử tải. | MUST |
| NFR-PERF-02 | Gợi ý chấm AI không chặn giao diện: Teacher nhận xác nhận đã tiếp nhận yêu cầu trong vòng 300 ms và thấy trạng thái đang xử lý / thành công / thất bại; quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại ở NFR-SEC-04) thì báo thất bại và cho thử lại. | Integration test với dịch vụ AI giả lập. | SHOULD |
| NFR-PERF-03 | Trang làm bài tải xong dưới 2 giây trên mạng 4G. | Công cụ đo hiệu năng trang web. | SHOULD |
| NFR-PERF-04 | Các màn hình thống kê và dashboard hiển thị dữ liệu dưới 1 giây. | Kiểm thử tải. | SHOULD |
| NFR-PERF-05 | Audio của đề Listening 30 phút tải xong trong 20 giây với mạng 10 Mbps. | Đo với audio 64 kbps, khoảng 14 MB. | SHOULD |

## 5. Bảo mật (SEC)

Vai trò và quyền sở hữu được kiểm tra ở server cho mọi yêu cầu (FR-AUTH-03). Các NFR dưới đây bổ sung yêu cầu về mật khẩu, đáp án, thông tin bí mật và dữ liệu nhận từ dịch vụ AI.

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-SEC-01 | Mật khẩu không bao giờ được lưu hay ghi log ở dạng đọc được (chỉ lưu dạng băm một chiều có salt); phiên đăng nhập hết hạn sau 24 giờ kể từ lúc đăng nhập. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi. | Kiểm tra dữ liệu lưu trữ không chứa mật khẩu dạng rõ. | MUST |
| NFR-SEC-02 | Dữ liệu đề gửi tới Student trong lúc làm bài (`in_progress`) tuyệt đối không chứa đáp án hay trường đúng/sai. Với Reading, đáp án và kết quả đúng/sai từng câu chỉ được trả cho chính chủ bài làm sau khi Attempt đã `submitted` và `graded` (`FR-GRD-06`, `CR-11`). Với Listening, đáp án và transcript chỉ được gửi sau deadline + 30 giây ân hạn (`FR-GRD-09`, `NFR-TIME-02`). | Kiểm tra dữ liệu hệ thống trả về khi đang làm bài (`in_progress`), với người không phải chủ bài, và ngay sau khi chủ bài nộp Reading (và trước/sau deadline + 30 giây với Listening). | MUST |
| NFR-SEC-03 | Thông tin bí mật (khóa dịch vụ AI, thông tin truy cập cơ sở dữ liệu, khóa ký phiên đăng nhập) không xuất hiện trong mã nguồn hay kho mã. | Công cụ quét bí mật chạy tự động trên mọi Pull Request. | MUST |
| NFR-SEC-04 | Kết quả từ dịch vụ AI được kiểm tra đúng định dạng và miền giá trị (band 0–9, bước 0,5) trước khi hiển thị; kết quả không hợp lệ được tự thử lại tối đa 2 lần rồi báo lỗi. | Unit test với kết quả sai định dạng. | SHOULD |
| NFR-SEC-05 | Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền. | Security test: người ngoài lớp bị từ chối; link hết hạn không mở được. | MUST |
| NFR-SEC-06 | Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu. | Integration: đổi đuôi file PDF thành MP3 vẫn bị từ chối. | MUST |
| NFR-SEC-07 | Bản ghi Speaking tự xóa sau 90 ngày kể từ khi công bố điểm. | Integration với đồng hồ giả lập. | SHOULD |

## 6. Khả dụng (USA)

Phòng thi phải quen thuộc với học sinh đã luyện trên IELTS on Computer; các màn hình còn lại hướng tới chuẩn truy cập cơ bản.

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-USA-01 | Giao diện thi giống bố cục IELTS on Computer: thanh trên cùng có tên thí sinh và đồng hồ, thanh điều hướng câu ở dưới, font không chân. | Review UI so với ảnh chụp tham chiếu. | MUST |
| NFR-USA-02 | Giao diện đạt chuẩn tương phản màu WCAG AA và mọi nút đều có nhãn cho trình đọc màn hình. | Công cụ kiểm tra accessibility. | SHOULD |
| NFR-USA-03 | Thu âm chạy trên Chrome, Edge và Firefox bản mới nhất. Trình duyệt không hỗ trợ được báo trước khi bắt đầu lượt làm. | Thử tay với micro thật trên 3 trình duyệt. | MUST |

## 7. Bảo trì và triển khai (MNT, DEP)

Các yêu cầu này giúp giảng viên chạy lại được hệ thống và kiểm tra được chất lượng mã.

| Mã | Yêu cầu | Cách kiểm chứng | Ưu tiên |
| --- | --- | --- | --- |
| NFR-MNT-01 | Phần xử lý nghiệp vụ có độ bao phủ test từ 60% trở lên; mọi thay đổi mã được kiểm thử tự động và có ít nhất 1 người review trước khi hợp nhất. | Báo cáo coverage và lịch sử review. | MUST |
| NFR-MNT-02 | Có tài liệu mô tả giao diện lập trình (API) của hệ thống, luôn khớp với bản đang triển khai. | Đối chiếu tài liệu với bản deploy. | MUST |
| NFR-DEP-01 | Ứng dụng truy cập được qua URL công khai; có script tạo dữ liệu demo (1 giáo viên, 2 lớp, 15 học sinh, 3 đề). | Chạy script trên môi trường mới. | MUST |

## 8. Truy vết NFR

Cột "Áp dụng cho" theo FRD mục 9 và Use Case Specification; cột "Công việc" theo Sprint Sheet (tab SRPINT AGILE PLANNING). Cả 13 NFR MUST của baseline MVP được chạy lại trên bản phát hành ở công việc 3.2 (Quân).

| Mã | Áp dụng cho | Công việc | Phụ trách |
| --- | --- | --- | --- |
| NFR-REL-01 | FR-TAKE-06, 07; UC-06 | S1: spike tự lưu và đồng bộ; S2: 2.3 tích hợp phòng thi, 2.6 test E2E | Vũ, Quang, Quân |
| NFR-REL-02 | FR-TAKE-06; UC-06 | S2: 2.3, 2.6 | Vũ, Quang, Quân |
| NFR-REL-03 | FR-TAKE-07; UC-06 | S2: 2.3 tích hợp phòng thi, 2.6 test E2E | Vũ, Quang, Quân |
| NFR-TIME-01 | FR-TAKE-01, 04; UC-06 | S2: 2.2 Attempt và đồng hồ theo hệ thống | Quang |
| NFR-TIME-02 | FR-TAKE-09; UC-06 | S2: 2.2 | Quang |
| NFR-PERF-01 | Mọi module | S2: 2.7 kiểm thử hiệu năng và bảo mật | Quân |
| NFR-PERF-02 | FR-GRD-07; UC-07 | S2: 2.9 AI gợi ý chấm (SHOULD, tùy chọn) | Quang |
| NFR-PERF-03 | Trang làm bài; UC-06 | Chưa có công việc | – |
| NFR-PERF-04 | FR-DSH-02, 03 | S2: 2.10 dashboard lớp và xuất CSV (SHOULD, tùy chọn) | Khánh |
| NFR-SEC-01 | FR-AUTH-01, 02; UC-01 | S1: AUTH; S2: 2.7 | Quân |
| NFR-SEC-02 | FR-TAKE-01, FR-GRD-06; UC-06, UC-08 | S2: 2.4 chấm Reading tự động và trang kết quả | Quang, Vũ |
| NFR-SEC-03 | Kho mã | S1: 1.5 nền tảng dự án (pipeline quét bí mật); S2: 2.7 | Quân |
| NFR-SEC-04 | FR-GRD-07; UC-07 | S2: 2.9 | Quang |
| NFR-USA-01 | FR-TAKE-02..05; UC-06 | S1: 1.6 thiết kế giao diện, phòng thi với dữ liệu giả | Khánh |
| NFR-USA-02 | Mọi màn hình | Chưa có công việc | – |
| NFR-MNT-01 | Quy trình phát triển | S1: 1.5, kiểm thử tự động Sprint 1; S2: 2.11 cổng chất lượng M2 | Quân, Vũ, cả nhóm |
| NFR-MNT-02 | API của hệ thống | S1: 1.3 thiết kế kiến trúc và hợp đồng API; Phát hành: 3.5 báo cáo, README và tài liệu API | Khánh, Quang, Quân |
| NFR-DEP-01 | Triển khai | S2: 2.8 triển khai staging và script dữ liệu demo; Phát hành: 3.3 | Khánh |
| NFR-REL-04 | FR-TAKE-15 | S3M: T-070, T-073 | Vũ |
| NFR-REL-05 | FR-TAKE-11 | S3M: T-065, T-073 | Vũ |
| NFR-TIME-03 | FR-TAKE-15 | S3M: T-068 | Vũ |
| NFR-SEC-05 | FR-EXM-08, FR-GRD-10, 11 | S3M: T-059 | Vũ |
| NFR-SEC-06 | FR-EXM-08, FR-TAKE-15 | S3M: T-059 | Vũ |
| NFR-SEC-07 | FR-TAKE-13 | S3M: T-081 (SHOULD) | Vũ |
| NFR-USA-03 | FR-TAKE-13, 14 | S3M: T-060, T-073 | Vũ |
| NFR-PERF-05 | FR-TAKE-11 | S3M: Đo ở T-065 | Vũ |

## 9. Tổng hợp và câu hỏi mở

### 9.1 Số yêu cầu theo nhóm

Hệ thống có 26 NFR: 19 MUST và 7 SHOULD (baseline MVP: 13 MUST, 5 SHOULD).

| Nhóm | MUST | SHOULD |
| --- | --- | --- |
| REL – Độ tin cậy | 5 | 0 |
| TIME – Thời gian | 3 | 0 |
| PERF – Hiệu năng | 1 | 4 |
| SEC – Bảo mật | 5 | 2 |
| USA – Khả dụng | 2 | 1 |
| MNT – Bảo trì | 2 | 0 |
| DEP – Triển khai | 1 | 0 |
| Tổng | 19 | 7 |

### 9.2 Câu hỏi mở

Câu hỏi dưới đây cần nhóm chốt trước bản phát hành.

| \# | Câu hỏi | Nguồn | Ảnh hưởng |
| --- | --- | --- | --- |
| 1 | NFR-PERF-03 và NFR-USA-02 (SHOULD) chưa có công việc nào trong Sprint Sheet. Nhóm có kiểm chứng hai yêu cầu này trước bản phát hành không? | Sprint Sheet | NFR-PERF-03, USA-02 |
