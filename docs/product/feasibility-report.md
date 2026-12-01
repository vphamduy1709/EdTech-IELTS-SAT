# Báo cáo Đánh giá Tính khả thi (Feasibility Report) – Nền tảng luyện thi IELTS (MVP)

-

## **1. Tóm tắt Điều hành (Executive Summary)**

Dự án xây dựng **Nền tảng luyện thi IELTS (MVP)** nhằm thay thế quy trình vận hành thủ công rời rạc hiện nay (Zalo, Google Forms, Google Docs, Google Meet) bằng một ứng dụng web tập trung cho hai kỹ năng **IELTS Reading** và **IELTS Writing Task 2**.

Sau quá trình rà soát và cắt giảm phạm vi (CR-01 đến CR-04) từ bản ý tưởng ban đầu xuống còn **35 yêu cầu chức năng MUST** (+ 8 SHOULD tùy chọn) và **13 yêu cầu phi chức năng MUST** (+ 5 SHOULD), dự án được đánh giá là **KHẢ THI** trên cả 5 phương diện: Kỹ thuật, Kinh tế, Lịch trình, Vận hành và Pháp lý/Bảo mật. Tuy nhiên, do đường găng trùng khít với quỹ thời gian 5 tuần thực thi (23/11 – 25/12/2026), tính khả thi phụ thuộc chặt chẽ vào việc giữ kỷ luật phạm vi và kiểm soát 2 rủi ro trọng yếu là ước lượng thiếu (R1) và độ phức tạp kỹ thuật của phòng thi (R2).

## **2. Đánh giá Tính khả thi Kỹ thuật (Technical Feasibility)**

### 2.1 Kiến trúc & Mức độ phức tạp nghiệp vụ

- **Các module nghiệp vụ nền (AUTH, CLS, EXM, ASG, GRD, DSH-01):** Sử dụng các luồng web chuẩn (xác thực phiên 24 giờ, phân quyền theo vai trò và quyền sở hữu phía server, CRUD lớp/đề/bài giao, tự chấm trắc nghiệm/điền từ, form chấm rubric 4 tiêu chí và làm tròn band IELTS). Nhóm hoàn toàn có thể triển khai bằng các công nghệ web phổ biến và tài liệu thiết kế hợp đồng API thống nhất ngay trong 2 ngày đầu.
- **Điểm nhấn thách thức kỹ thuật – Phòng thi (TAKE):** Bao gồm giao diện chia đôi màn hình chuẩn IELTS on Computer (NFR-USA-01), lưu cục bộ trên trình duyệt trong ≤ 1 giây, đồng bộ lên server trong ≤ 10 giây, tiếp tục làm bài khi mất mạng (NFR-REL-01, 02), đồng hồ do server quyết định chống gian lận chỉnh giờ máy (NFR-TIME-01) và ân hạn nộp bài 30 giây (NFR-TIME-02).
    - *Biện pháp đảm bảo khả thi:* Dựng giao diện phòng thi sớm từ tuần 1 với dữ liệu giả (Hoạt động H có 4 ngày float); dành 1 ngày thử nghiệm kỹ thuật (*spike*) chứng minh cơ chế tự lưu; áp dụng lập trình cặp (Vũ + Quang) cho giai đoạn tích hợp (Hoạt động J); viết test E2E sớm để kiểm chứng.
- **Đồng bộ trước khi tải lại & khôi phục Attempt (FR-TAKE-07, NFR-REL-03): T**rước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server; khi vào lại Attempt còn hạn (hoặc mở trên máy khác), hệ thống giữ bản trả lời cập nhật sau cùng (NFR-REL-03) và tính thời gian còn lại trực tiếp từ mốc kết thúc trên server (end\_at), đảm bảo không mất bài và không sai lệch đồng hồ.

### 2.2 Tích hợp Dịch vụ bên ngoài & Khả năng mở rộng

- **Dịch vụ họp trực tuyến (Google Meet / Zoom):** Không tích hợp API phức tạp; giáo viên chỉ dán đường dẫn URL thủ công vào buổi học (FR-CLS-05), loại bỏ hoàn toàn rủi ro OAuth/API bên thứ ba.
- **Dịch vụ AI (FR-GRD-07 – SHOULD):** Được thiết kế tách rời và không chặn luồng chính (tiếp nhận bất đồng bộ ≤ 300 ms, timeout 90 giây tính cả các lần thử lại, kiểm tra định dạng/miền giá trị đầu ra và tự thử lại tối đa 2 lần). Toàn bộ hệ thống MUST vẫn hoạt động bình thường khi dịch vụ AI tắt hoặc vượt ngân sách.
- **Khả năng mở rộng dữ liệu:** Mô hình dữ liệu 12 thực thể vận hành ở chế độ single-tenant cho MVP nhưng được thiết kế chuẩn hóa để có thể mở rộng lên multi-tenant (nhiều trung tâm) và bổ sung các kỹ năng khác (Digital SAT, Listening, Speaking) ở các giai đoạn sau.

**Kết luận Kỹ thuật: Khả thi** (Mức độ rủi ro trung bình tại module TAKE, đã có phương án kỹ thuật giảm thiểu).

## **3. Đánh giá Tính khả thi Kinh tế (Economic Feasibility)**

### 3.1 Cấu trúc chi phí triển khai MVP

| Khoản mục chi phí | Nguồn lực / Giải pháp | Chi phí dự kiến | Ghi chú |
| --- | --- | --- | --- |
| **Nhân lực phát triển** | 4 sinh viên nhóm 11 (62,5 ngày-người baseline) | 0 VNĐ | Thực hiện trong khuôn khổ học phần SE |
| **Hạ tầng triển khai & CSDL** | Nền tảng hosting/DB gói miễn phí (Free tier) | 0 VNĐ | Đáp ứng NFR-DEP-01 (URL công khai & staging) |
| **Dịch vụ AI (LLM API)** | Chỉ dùng cho FR-GRD-07 (SHOULD) | < 10 USD | Cảnh báo khi chạm ngưỡng 5 USD; dùng AI giả lập khi chạy test tự động |
| **Công cụ quản lý & CI/CD** | GitHub, Google Workspace, công cụ lint/test mã nguồn mở | 0 VNĐ | Tích hợp kiểm thử & quét bí mật tự động trên mọi PR |

### 3.2 Giá trị kinh doanh & Tiềm năng thương mại hóa

- **Mô hình B2B SaaS:** Nhắm tới giáo viên IELTS độc lập và trung tâm luyện thi quy mô vừa/nhỏ (Product Description, Edtech SAT & IELTS.pdf).
- **Hiệu quả kinh tế cho người dùng:** Giảm thời gian vận hành thủ công (giao bài, nhắc hạn, thu bài, lưu hồ sơ điểm) và rút ngắn thời gian chấm chữa Writing tự luận — trong đó tính năng gợi ý chấm AI (P1-1) và dashboard theo dõi lớp (P1-2) là động lực chính tạo khả năng chi trả khi thương mại hóa.

**Kết luận Kinh tế: Rất khả thi** (Chi phí tài chính gần như bằng 0, trần rủi ro chi phí AI < 10 USD).

## **4. Đánh giá Tính khả thi Lịch trình & Nguồn lực (Schedule & Resource Feasibility)**

### 4.1 Đối chiếu Năng lực nhóm và Ước lượng khối lượng (PERT / CPM)

- **Thời gian thực thi:** 5 tuần (23/11 – 25/12/2026), gồm Sprint 1 (23/11 – 04/12), Sprint 2 (07/12 – 18/12, chốt tính năng 18/12) và Tuần phát hành/bảo vệ (21/12 – 25/12). *(Ghi chú: 3 tuần trước đó từ Tuần 9–11 đã hoàn tất giai đoạn Khởi tạo & Đặc tả yêu cầu; SRS mục 1.1/2.4 đã ghi rõ 8 tuần gồm 3 tuần khởi tạo và 5 tuần phát triển).*
- **Năng lực lý tưởng của nhóm:** 4 thành viên × 3,5 ngày-người/tuần × 5 tuần = **70,0 ngày-người** (17,5 ngày-người/thành viên).
- **Tổng công sức ước lượng baseline (22 gói WBS – 35 FR MUST): 62,5 ngày-người** (độ lệch chuẩn σ ≈ 2,4 ngày-người; 85% khả năng hoàn thành ≤ 65,0 ngày-người và 95% khả năng ≤ 66,5 ngày-người).
- **Biên độ dự trữ:** Dư **7,5 ngày-người (11%)** trên tổng quỹ năng lực và có **2 ngày dự trữ (17–18/12)** ngay trước mốc chốt tính năng trên đường găng dài đúng **25 ngày làm việc** (A → D → F → G → I → J → K/M → Dự trữ → N → O).
- **Phân bổ cho yêu cầu SHOULD:** 8 yêu cầu SHOULD cần thêm khoảng **11,2 ngày-người**, được tách hoàn toàn khỏi baseline; chỉ kéo vào Sprint 2 nếu velocity Sprint 1 đạt ≥ 100% kế hoạch.

### 4.2 Rủi ro tiến độ & Phương án dự phòng

- **Điểm nghẽn nhân sự:** Quang nằm trên hầu hết các hoạt động găng (D, F, G, I, J, K); Khánh làm song song UI các module này và nắm code qua review chéo để sẵn sàng thay thế khi cần (R3).
- **Kế hoạch cắt giảm khi trễ (Contingency Plan):** Nếu đường găng trễ quá 2 ngày dự trữ hoặc velocity Sprint 1 dưới 80%, nhóm cắt theo thứ tự ưu tiên mà **không dời mốc 18/12**: (1) Không kéo SHOULD vào Sprint 2 → (2) Tối giản trang trí UI ngoài phòng thi → (3) Xin phép PO & Giảng viên hạ FR-CLS-05, 06 (lịch học) và FR-DSH-01 xuống SHOULD → (4) Giới hạn đề Reading còn 1 passage (FR-EXM-01). Tuyệt đối không cắt phòng thi (TAKE), độ tin cậy/thời gian (NFR-REL, TIME), chống lộ đáp án (NFR-SEC-02) và chấm Writing rubric.

**Kết luận Lịch trình: Khả thi có điều kiện** (Đường găng không có độ trễ tự do, đòi hỏi chốt API trong 2 ngày đầu và kiểm soát chặt chống phình phạm vi).

## **5. Đánh giá Tính khả thi Vận hành (Operational Feasibility)**

- **Phù hợp thói quen người dùng mục tiêu:** Giao diện hoàn toàn bằng tiếng Việt (trừ nội dung đề thi tiếng Anh), quy trình soạn đề giữ nguyên xuống dòng/chia đoạn khi dán văn bản, link phòng học dán tay quen thuộc với giáo viên.
- **Đảm bảo tính kỷ luật & tin cậy trong thi thử:** Phòng thi máy tính ≥ 1280 × 720 mô phỏng đúng IELTS on Computer; đáp ứng hiệu năng mục tiêu **p95 < 500 ms** trên quy mô 50 học sinh × 20 bài được giao (NFR-PERF-01).
- **Dễ kiểm thử và bàn giao:** Áp dụng 5 cấp kiểm thử (Unit, Integration, E2E, Hiệu năng/Bảo mật, UAT), yêu cầu độ bao phủ nghiệp vụ **≥ 60%**, có script khởi tạo dữ liệu demo tự động (1 giáo viên, 2 lớp, 15 học sinh, 3 đề) giúp giảng viên và người đánh giá chạy lại hệ thống dễ dàng (NFR-DEP-01).

**Kết luận Vận hành: Khả thi cao.**

## **6. Đánh giá Tính khả thi Pháp lý, Bản quyền & Bảo mật (Legal & Security Feasibility)**

- **Bản quyền học liệu:** Nền tảng hoạt động theo cơ chế công cụ quản lý lớp học nội bộ; hệ thống giả định giáo viên tự chịu trách nhiệm về quyền sử dụng hợp pháp đối với nội dung đề thi tự nhập (SRS 2.5), không tự thu thập hay phân phối đề thi thương mại trái phép.
- **An toàn & Bảo mật dữ liệu:**
    - Mật khẩu chỉ lưu dưới dạng băm một chiều có salt, không ghi log plaintext; phiên hết hạn sau 24 giờ (NFR-SEC-01).
    - Mọi truy vấn dữ liệu đều xác thực vai trò và quyền sở hữu phía server (FR-AUTH-03).
    - Chống lộ đáp án tuyệt đối: không trả về đáp án cho học sinh trước deadline + 30 giây ân hạn (NFR-SEC-02).
    - Bí mật hệ thống (API key, thông tin DB, khóa ký phiên) quản lý qua biến môi trường và quét tự động trên mọi Pull Request (NFR-SEC-03).
- **Quyền riêng tư người dùng:** Thu thập dữ liệu tối thiểu (họ tên, email, bài làm, điểm số); không lưu thông tin thẻ thanh toán hay dữ liệu định danh phụ huynh trong phạm vi MVP.

**Kết luận Pháp lý & Bảo mật: Khả thi.**

## **7. Tổng hợp Đánh giá & Khuyến nghị**

| **Khía cạnh** | **Mức độ khả thi** | **Rủi ro chính** | **Điều kiện & Biện pháp kiểm soát** |
| --- | --- | --- | --- |
| Kỹ thuật | Khả thi | Độ phức tạp tự lưu/offline & đồng hồ server ở phòng thi (R2); lệch hiểu API (R7) | Chốt hợp đồng API trong 2 ngày đầu; spike kỹ thuật 1 ngày; dựng phòng thi từ tuần 1; cặp code + E2E sớm. |
| Kinh tế | Rất khả thi | Vượt ngân sách AI 10 USD (R10) | Hạ tầng 0 đồng; giữ FR-GRD-07 ở mức SHOULD; mock AI trong kiểm thử tự động; cảnh báo ở mức 5 USD. |
| Lịch trình | Khả thi có điều kiện | Ước lượng thiếu (R1), quá tải người trên đường găng (R3), trùng lịch thi (R4) | Không đưa SHOULD vào baseline; giữ 2 ngày đệm trước 18/12; áp dụng thứ tự cắt giảm dự phòng nếu trễ. |
| Vận hành | Khả thi cao | Hạ tầng miễn phí chậm/lỗi khi demo (R5) | Kiểm thử tải 50 HS × 20 bài; chạy thử staging 1 giờ trước bảo vệ; chuẩn bị sẵn video demo \~7 phút. |
| Pháp lý & Bảo mật | Khả thi | Lộ đáp án trước deadline + 30 giây ân hạn; lộ khóa bí mật trong repo (R9) | Kiểm soát đáp án tại backend (NFR-SEC-02); quét bí mật tự động trên mọi PR (NFR-SEC-03). |

**Khuyến nghị quyết định: Phê duyệt triển khai dự án theo phạm vi MVP đã rút gọn (35 FR MUST, 13 NFR MUST)**, ưu tiên hoàn thành dứt điểm luồng cốt lõi từ quản lý lớp – soạn đề – giao bài – phòng thi – chấm bài trước khi cân nhắc kéo các tính năng SHOULD (FR-GRD-07, FR-DSH-02) vào cuối Sprint 2.
