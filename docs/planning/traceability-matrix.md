# Product Backlog & Traceability Matrix

> Đồng bộ từ Google Sheet `Edtech SAT & IELTS` (tab `06 Backlog & Traceability`).

> Cuối file có thêm [ánh xạ Use Case và Business Rule](#ánh-xạ-use-case-và-business-rule) và [ánh xạ User Story, AC và TC](#ánh-xạ-user-story-ac-và-tc).

> [T-045, kiểm thử local 28/12/2026](uat-t045.md) · 57 ca Playwright trên Chromium, Firefox, Edge có kết quả Pass (54/57 lần đầu; retest 18/18 của ba file sửa từ đó); backend 266/266, frontend 184/184. TC-013/014, TC-017–022, TC-026/027/029 đã kiểm chứng tích hợp trên ứng viên T-028 `57a62c4` cùng thay đổi T-045. Registry đã cập nhật liên kết test; chờ PR/CI, nghiệm thu staging và xác nhận Sheet trước khi cập nhật trạng thái bản phát hành.

> Sprint 3 (mới), CR-10 ngày 27/12/2026: thêm 22 FR và 8 NFR, do Vũ phụ trách. Cột ngày theo lịch S3M ngày 28/12/2026 trong `sprint-plan.md`; các dòng SHOULD trong hàng đợi chưa có ngày. SP là tổng SP của các task liên kết nên không cộng dồn giữa các dòng.

> CR-12 ngày 31/12/2026: thêm FR-AUTH-04 (SHOULD) cho trang giới thiệu, do Vũ phụ trách (`T-082`).

> [T-037, kiểm tra local 18/12/2026](t-037-verification.md) · TC-004 (NFR-SEC-01) và TC-026 (NFR-SEC-02, FR-GRD-06) đạt hồi quy. TC-031 (NFR-PERF-01) đạt 3/3 ở phương án A, stress FAIL. Cần PO/reviewer xác nhận nhịp 120 giây. TC-032 (NFR-SEC-03) quét local sạch, đối chiếu CI theo SHA của PR. Giữ nguyên snapshot Sheet.

> Ghi nhận local T-017 ngày 01/12/2026: TC-006 (FR-CLS-02/03) và TC-007 (FR-CLS-05/06) đã có test tự động tại `e2e/tests/classroom.spec.ts`, qua Chromium/Firefox/Edge ở 1280×720 với backend và PostgreSQL thật. Registry `traceability.json` đã cập nhật `implemented`. Các cột nghiệm thu và trạng thái Google Sheet trong snapshot dưới đây chưa được thay đổi; còn chờ PR/CI, review wireframe và staging.

> Ghi nhận T-018 ngày 02/12/2026 (PR #16): TC-009, TC-010, TC-011 có test tự động tại `backend/src/modules/exam/__tests__/` và CI xanh. TC-010 lúc đó mới đạt phần server; phần giao diện và TC-008 đã hoàn tất ở T-019 (ghi chú bên dưới). Trạng thái trên Google Sheet cập nhật sau khi PR được merge; nghiệm thu vẫn Pending.

> Ghi nhận local T-022 ngày 04/12/2026. Sau khi áp dụng [Design 1 của T-013](../design/design-1/exam-room/wireframe.html), TC-016 (FR-TAKE-02/03/10) và TC-018 (FR-TAKE-05) đã qua Playwright tại 1280 × 720 trên Chromium, Firefox và Microsoft Edge với đăng nhập thật. Đã đối chiếu Reading và Writing với wireframe tại 1280 × 720 và 1600 × 900. Vitest kiểm tra đồng hồ, trạng thái offline và xác nhận nộp mô phỏng. TC-017, TC-022 và TC-024 tiếp tục theo kế hoạch Sprint 2. Các cột bên dưới phản ánh snapshot Google Sheet.

> Ghi nhận ngày 05/12/2026 sau khi merge PR #21 (T-020, T-021), PR #20 (T-019) và PR #17 (T-022), CI trên `main` (ece3b7f) xanh. TC-008 và phần giao diện của TC-010 có Playwright tại `e2e/tests/exam-authoring.spec.ts` cùng Vitest tại `frontend/src/features/exam/__tests__/`. TC-012 và TC-014 có Vitest tại `backend/src/modules/assignment/__tests__/assignment.test.ts`; TC-013 có Playwright tại `e2e/tests/assignment.spec.ts`, trong đó trạng thái Đã nộp/Đã chấm dùng trường lượt làm bổ sung vào phản hồi API vì T-027 chưa lưu Attempt. TC-016 và TC-018 chạy trên phòng thi dữ liệu giả. Cột trạng thái bên dưới đã cập nhật theo kết quả này; nghiệm thu (Acceptance Status) vẫn Pending chờ PO và Google Sheet.

> Ghi nhận T-023 ngày 06/12/2026: hoàn tất Spike tự lưu trên thiết bị (IndexedDB) & đồng bộ nền theo API-29/§7.2 với ADR đã PO duyệt tại `specs/005-exam-room-ui/spike-autosave-adr.md` và 36 Vitest test trong `frontend/src/features/exam-room/__tests__/`. Cập nhật `FR-TAKE-06`, `NFR-REL-01`, `NFR-REL-02`, `NFR-REL-03` sang `In Progress` (chờ tích hợp Attempt API thật ở Sprint 2 cho `TC-019`, `TC-020`, `TC-021`).

> CR-13 ngày 31/12/2026: file test được chia lại theo UC và US, mã AC đổi sang dạng `AC<n>-<US>`. Tên file test trong các ghi nhận ở trên là tên tại thời điểm chạy; vị trí hiện tại của từng TC xem [`traceability.json`](traceability.json).

> CR-14 ngày 01/01/2027: cột Linked Test Case IDs cập nhật theo 143 TC mới tách ra (mỗi TC tối đa một AC). Cột Testing Status là kết quả tại thời điểm chạy, chưa tính các TC mới. Bảng TC cũ – mới: [`ac-code-mapping.md`](ac-code-mapping.md).

> CR-15 ngày 01/01/2027: cột Linked Test Case IDs thêm TC của Listening, Speaking và các story chưa làm. Cột Testing Status ghi `Pass` khi mọi TC liên kết đều `Pass` trong [`testing-and-quality.md`](testing-and-quality.md); cột Implementation Status và Acceptance Status vẫn theo Google Sheet.

| Requirement ID | Type | Module | Requirement | Priority | Related Use Case | Feature ID | Owner | Acceptance Criteria | Acceptance Status | Notes | Linked Task IDs | Task Count | Linked SP | Linked Test Case IDs | Implementation Status | Testing Status | Coverage Flag | Latest Planned End | Delivery Forecast |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FR-AUTH-01 | FR | AUTH | Người dùng đăng ký bằng họ tên, email, mật khẩu (tối thiểu 8 ký tự) và chọn vai trò Teacher hoặc Student. Email là duy nhất. | MUST | UC-01 | F01 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-014, T-015 | 2 | 5 | TC-001, TC-070, TC-071, TC-072, TC-073 | Done | Pass | OK | 2026-12-02 | On plan |
| FR-AUTH-02 | FR | AUTH | Người dùng đăng nhập bằng email + mật khẩu; đăng xuất thì phiên đăng nhập kết thúc và các trang cần đăng nhập không truy cập được nữa. | MUST | UC-01 | F01 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-014, T-015 | 2.0 | 5.0 | TC-002, TC-074, TC-075, TC-076, TC-077, TC-078 | Done | Pass | OK | 2026-12-02 | On plan |
| FR-AUTH-03 | FR | AUTH | Hệ thống kiểm tra vai trò và quyền sở hữu với mọi yêu cầu truy cập dữ liệu, không chỉ ẩn chức năng trên giao diện; ví dụ học sinh chỉ xem được lớp mình đã tham gia. | MUST | UC-01 | F01 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-014, T-024 | 2.0 | 8.0 | TC-003, TC-041, TC-079, TC-080, TC-081, TC-082 | In Progress | Pass | OK | 2026-12-04 | On plan |
| FR-AUTH-04 | FR | AUTH | Người chưa đăng nhập xem được trang giới thiệu sản phẩm và mở form đăng ký, đăng nhập ngay trên trang đó. Tính năng chưa có trong app phải ghi nhãn "Sắp có". | SHOULD | UC-01 | F01 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-12 | T-082 | 1.0 | 3.0 | TC-067, TC-068, TC-069, TC-083, TC-084, TC-085, TC-086, TC-087, TC-088, TC-089 | Done | Pass | OK |  | S3M: hàng đợi SHOULD |
| FR-CLS-01 | FR | CLS | Teacher tạo, sửa và lưu trữ (archive) lớp với tên, mô tả, band mục tiêu. | MUST | UC-02 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Đã chốt 28/11/2026 (FRD §10.2 #1, BR-CLS-02): lớp lưu trữ ẩn khỏi danh sách lớp đang học, mã hết hiệu lực; học sinh vẫn xem lại bài và kết quả cũ (chỉ đọc) | T-016, T-017 | 2.0 | 5.0 | TC-005, TC-090, TC-091, TC-092, TC-093, TC-094, TC-095, TC-096, TC-273 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-02 | FR | CLS | Mỗi lớp có mã tham gia 6 ký tự; Teacher có thể tạo lại mã. | MUST | UC-02 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-016, T-017 | 2.0 | 5.0 | TC-097 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-03 | FR | CLS | Student nhập mã lớp để tham gia; một học sinh có thể học nhiều lớp. | MUST | UC-03 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-016, T-017 | 2.0 | 5.0 | TC-006, TC-098, TC-099, TC-100, TC-101, TC-102 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-04 | FR | CLS | Teacher xem danh sách học sinh trong lớp và xóa học sinh khỏi lớp. | MUST | UC-02 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Đã chốt 28/11/2026 (FRD §10.2 #2, BR-CLS-06): Teacher vẫn giữ điểm cũ, học sinh không còn thấy lớp; không xóa được khi còn Attempt chưa đóng | T-016, T-017 | 2.0 | 5.0 | TC-103, TC-104, TC-105, TC-106 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-05 | FR | CLS | Teacher tạo buổi học (ngày, giờ bắt đầu, giờ kết thúc, link Google Meet/Zoom dán tay). | MUST | UC-02 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-016, T-017 | 2.0 | 5.0 | TC-007, TC-107, TC-108 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-06 | FR | CLS | Student xem lịch các buổi sắp tới của mọi lớp và bấm vào link phòng học. | MUST | UC-03 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-016, T-017 | 2.0 | 5.0 | TC-109, TC-110 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-CLS-07 | FR | CLS | Sau khi buổi học kết thúc, Teacher viết nhận xét riêng cho từng học sinh; học sinh đó xem được nhận xét. | SHOULD | UC-02 | F02 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-051 | 1.0 | 3.0 | TC-111, TC-112, TC-113 | Not Started | Not Run | OK |  | Backlog: ngoài MVP |
| FR-ASG-01 | FR | ASG | Teacher giao một đề đã xuất bản cho một lớp, gồm: thời điểm mở, deadline, thời lượng làm bài (phút). | MUST | UC-05 | F04 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Đã chốt theo API contract v1.1 (FRD §10.2 #3): không hỗ trợ gia hạn deadline hoặc hủy bài đã giao trong MVP | T-020, T-021 | 2.0 | 5.0 | TC-012, TC-144, TC-145, TC-146, TC-147, TC-148 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-ASG-02 | FR | ASG | Ngoài khoảng \[mở, deadline\], hệ thống không cho bắt đầu làm bài; cổng tự đóng khi quá deadline. | MUST | UC-05 | F04 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-020 | 1.0 | 3.0 | TC-149, TC-150, TC-151 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-ASG-03 | FR | ASG | Student thấy danh sách bài được giao với trạng thái: Chưa mở / Đang mở / Đã nộp / Đã chấm / Quá hạn. | MUST | UC-05 (đề xuất bổ sung) | F04 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | FRD đề xuất thêm vào cột Yêu cầu liên quan của UC-05 | T-020, T-021 | 2.0 | 5.0 | TC-013, TC-152 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-ASG-04 | FR | ASG | Teacher xem danh sách nộp bài của từng bài được giao: ai đã nộp, nộp lúc nào, điểm, ai chưa nộp. | MUST | UC-05 | F04 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-020, T-021 | 2.0 | 5.0 | TC-014 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-ASG-05 | FR | ASG | Teacher giao đề của cả 4 kỹ năng. Với Listening và Speaking, hệ thống điền sẵn thời lượng tối thiểu, chặn giá trị nhỏ hơn và hiện đúng 5 trạng thái cho Student. | MUST | UC-05 | F04 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-057, T-061, T-066 | 3.0 | 15.0 | TC-038, TC-043, TC-057, TC-246, TC-247, TC-248, TC-249, TC-250, TC-251 | Not Started | Not Run | OK | 2027-03-17 | S3M: theo lịch |
| FR-EXM-01 | FR | EXM | Teacher tạo đề Reading gồm 1–3 passage. Mỗi passage có tiêu đề và nội dung do Teacher dán vào (giữ nguyên xuống dòng, chia đoạn). Mỗi passage chứa các nhóm câu hỏi; mỗi nhóm có một đoạn hướng dẫn (ví dụ "Questions 1–5: Do the following statements agree…"). | MUST | UC-04 | F03 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-018, T-019 | 2.0 | 8.0 | TC-114, TC-115 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-EXM-02 | FR | EXM | Khi thêm câu hỏi, Teacher chọn dạng câu và giao diện hiển thị form nhập tương ứng (bảng 4.2). Câu mới mặc định lấy dạng của câu liền trước. | MUST | UC-04 | F03 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-018, T-019, T-036 | 3.0 | 13.0 | TC-008, TC-116, TC-117, TC-118, TC-119 | In Progress | Pass | OK | 2026-12-18 | On plan |
| FR-EXM-03 | FR | EXM | Teacher tạo đề Writing Task 2 gồm đề bài và số từ tối thiểu (mặc định 250). | MUST | UC-04 | F03 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-018, T-019 | 2.0 | 8.0 | TC-009, TC-121, TC-122, TC-123 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-EXM-04 | FR | EXM | Đề có 2 trạng thái Nháp / Đã xuất bản; đề được lưu nháp bất kỳ lúc nào. Chỉ xuất bản được khi mọi câu đủ trường bắt buộc và có đáp án; câu nào thiếu được đánh dấu cảnh báo. Đề đã được giao thì bị khóa toàn bộ nội dung ảnh hưởng tới hiển thị và chấm điểm (passage, nhóm câu, câu hỏi, thứ tự câu, đáp án, đề bài và số từ tối thiểu); chỉ tiêu đề còn sửa được. Muốn đổi nội dung thì tạo đề mới. | MUST | UC-04 | F03 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-018, T-019, T-024, T-036 | 4.0 | 18.0 | TC-010, TC-124, TC-125, TC-126, TC-127, TC-128, TC-129, TC-130, TC-131, TC-132, TC-237 | In Progress | Pass | OK | 2026-12-18 | On plan |
| FR-EXM-05 | FR | EXM | Khi đề chưa được giao, Teacher thêm, xóa, đổi thứ tự câu và nhóm câu; số thứ tự câu tự đánh lại liên tục trong toàn đề. | MUST | UC-04 | F03 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-018, T-019 | 2.0 | 8.0 | TC-011, TC-120 | Done | Pass | OK | 2026-12-04 | On plan |
| FR-EXM-06 | FR | EXM | Hỗ trợ thêm dạng Matching Headings; thêm dạng mới không làm thay đổi các dạng đã có. | SHOULD | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-052 | 1.0 | 3.0 | TC-062, TC-133 | Not Started | Not Run | OK |  | Hàng đợi SHOULD của Sprint 3 (mới) |
| FR-EXM-07 | FR | EXM | Teacher tạo đề Listening gồm 1–4 part. Mỗi part có audio, transcript tùy chọn và các nhóm câu hỏi có hướng dẫn, dùng dạng Multiple Choice và Điền từ. | MUST | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-061, T-064 | 2.0 | 10.0 | TC-039, TC-057, TC-241, TC-242 | Not Started | Not Run | OK | 2027-03-02 | S3M: theo lịch |
| FR-EXM-08 | FR | EXM | Teacher tải audio lên, thấy tiến độ, thời lượng, nghe thử và thay file khi đề chưa giao. File sai loại hoặc quá dung lượng bị từ chối. | MUST | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-059, T-064 | 2.0 | 13.0 | TC-040, TC-238, TC-239 | Not Started | Not Run | OK | 2027-03-02 | S3M: theo lịch |
| FR-EXM-09 | FR | EXM | Teacher tạo đề Speaking gồm câu hỏi Part 1, thẻ đề Part 2 và câu hỏi Part 3, có xem trước tổng thời gian. | MUST | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-066, T-067 | 2.0 | 8.0 | TC-042, TC-057, TC-245 | Not Started | Not Run | OK | 2027-03-19 | S3M: theo lịch |
| FR-EXM-10 | FR | EXM | Hệ thống kiểm tra điều kiện xuất bản và khóa nội dung sau khi giao cho đề Listening và Speaking, như FR-EXM-04. | MUST | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-061, T-066 | 2.0 | 10.0 | TC-039, TC-042, TC-240, TC-241, TC-243, TC-244 | Not Started | Not Run | OK | 2027-03-17 | S3M: theo lịch |
| FR-EXM-11 | FR | EXM | Teacher tạo đề Writing gồm Task 1 có hình, Task 2 hoặc cả hai. | MUST | UC-04, UC-06 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-074, T-075 | 2.0 | 13.0 | TC-060, TC-134, TC-135, TC-136, TC-137, TC-138 | Not Started | Not Run | OK | 2027-02-02 | S3M: theo lịch |
| FR-EXM-12 | FR | EXM | Hỗ trợ dạng Matching Information và Matching Features. | SHOULD | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-076, T-078 | 2.0 | 13.0 | TC-140, TC-142, TC-143 | Not Started | Not Run | OK |  | S3M: hàng đợi SHOULD |
| FR-EXM-13 | FR | EXM | Hỗ trợ dạng Multiple Choice nhiều đáp án, kèm bảng band cho các đề có số câu khác 13 và 40. | SHOULD | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-077, T-078 | 2.0 | 13.0 | TC-063, TC-139, TC-141 | Not Started | Not Run | OK |  | S3M: hàng đợi SHOULD |
| FR-EXM-14 | FR | EXM | Hỗ trợ dạng gắn nhãn bản đồ, sơ đồ trên hình. | SHOULD | UC-04 | F03 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-078, T-080 | 2.0 | 11.0 | TC-064 | Not Started | Not Run | OK |  | S3M: hàng đợi SHOULD |
| FR-TAKE-01 | FR | TAKE | Khi Student bấm Bắt đầu, hệ thống tạo một Attempt, ghi thời điểm bắt đầu và xác định thời điểm kết thúc là mốc sớm hơn giữa (thời điểm bắt đầu + thời lượng) và deadline. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-027, T-035, T-036 | 3.0 | 18.0 | TC-015, TC-153, TC-154, TC-155, TC-156, TC-157, TC-158, TC-159, TC-160, TC-161, TC-162, TC-163, TC-164, TC-165, TC-166, TC-167 | Not Started | Pass | OK | 2026-12-18 | On plan |
| FR-TAKE-02 | FR | TAKE | Giao diện Reading chia đôi: passage bên trái, câu hỏi bên phải, kéo được thanh chia để đổi độ rộng; mỗi bên cuộn độc lập. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-013, T-022 | 2.0 | 13.0 | TC-016, TC-168, TC-169 | Done | Pass | OK | 2026-12-03 | On plan |
| FR-TAKE-03 | FR | TAKE | Thanh điều hướng câu hỏi ở chân trang hiển thị trạng thái đã trả lời / chưa trả lời / đánh dấu xem lại, bấm vào để nhảy tới câu. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-013, T-022 | 2.0 | 13.0 | TC-016, TC-168, TC-169 | Done | Pass | OK | 2026-12-03 | On plan |
| FR-TAKE-04 | FR | TAKE | Đồng hồ đếm ngược hiển thị thời gian còn lại đến thời điểm kết thúc do hệ thống xác định (FR-TAKE-01); đổi màu cảnh báo khi còn 5 phút. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-022, T-027 | 2.0 | 16.0 | TC-017, TC-170 | In Progress | Pass | OK | 2026-12-10 | On plan |
| FR-TAKE-05 | FR | TAKE | Giao diện Writing có đề bài bên trái, ô soạn thảo bên phải và bộ đếm từ cập nhật theo thời gian thực. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-013, T-022 | 2.0 | 13.0 | TC-018 | Done | Pass | OK | 2026-12-03 | On plan |
| FR-TAKE-06 | FR | TAKE | Mọi thay đổi câu trả lời được tự lưu (chi tiết ở NFR-REL-01). | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-023, T-027, T-028, T-029 | 4.0 | 23.0 | TC-019, TC-171, TC-172, TC-173, TC-174, TC-175, TC-176, TC-177, TC-178, TC-179 | In Progress | Pass | OK | 2026-12-16 | On plan |
| FR-TAKE-07 | FR | TAKE | Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server. Khi tải lại trang hoặc đăng nhập trên máy khác trong lúc Attempt còn hạn, học sinh vào lại đúng Attempt đó, khôi phục câu trả lời (giữ bản cập nhật sau cùng theo NFR-REL-03) và thời gian còn lại theo giờ server. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Đã đồng bộ theo baseline SRS/BR-TAKE-04 (CR-08) | T-028, T-029, T-036 | 3.0 | 18.0 | TC-021, TC-180, TC-181, TC-182, TC-183, TC-184 | Not Started | Pass | OK | 2026-12-18 | On plan |
| FR-TAKE-08 | FR | TAKE | Student bấm Nộp bài, xác nhận qua hộp thoại hiển thị số câu chưa trả lời. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-022 | 1.0 | 8.0 | TC-022, TC-185, TC-186, TC-187, TC-188, TC-189, TC-190, TC-191, TC-192, TC-193 | Done | Pass | OK | 2026-12-03 | On plan |
| FR-TAKE-09 | FR | TAKE | Khi hết giờ, bài được tự động nộp; nếu thiết bị của học sinh mất kết nối hoặc đã đóng, hệ thống vẫn tự đóng Attempt bằng bản lưu cuối cùng | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-027, T-035 | 2.0 | 13.0 | TC-023, TC-194, TC-195, TC-196, TC-197, TC-198, TC-199, TC-200, TC-201, TC-202 | Not Started | Pass | OK | 2026-12-17 | On plan |
| FR-TAKE-10 | FR | TAKE | Student đánh dấu "Xem lại" cho từng câu. | MUST | UC-06 | F05 | Quang | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-022 | 1.0 | 8.0 | TC-016, TC-168, TC-169 | Done | Pass | OK | 2026-12-03 | On plan |
| FR-TAKE-11 | FR | TAKE | Phòng thi Listening có thử loa, tải trước audio, câu hỏi theo part, thanh điều hướng câu, đánh dấu xem lại và đồng hồ. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-065 | 1.0 | 8.0 | TC-044, TC-252, TC-253 | Not Started | Not Run | OK | 2027-03-09 | S3M: theo lịch |
| FR-TAKE-12 | FR | TAKE | Audio phát đúng một lần, không tua, không phát lại. Tải lại trang thì nghe tiếp từ vị trí đã ghi nhận. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-062, T-065 | 2.0 | 13.0 | TC-045, TC-046, TC-254, TC-255 | Not Started | Not Run | OK | 2027-03-09 | S3M: theo lịch |
| FR-TAKE-13 | FR | TAKE | Trước bài Speaking, Student cấp quyền micro, thu thử, nghe lại và xác nhận thông báo về bản ghi. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-069 | 1.0 | 8.0 | TC-050, TC-256, TC-257 | Not Started | Not Run | OK | 2027-04-02 | S3M: theo lịch |
| FR-TAKE-14 | FR | TAKE | Phòng thi Speaking hiện từng câu hỏi, đếm thời gian chuẩn bị và trả lời, tự thu và tự sang câu kế. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-069 | 1.0 | 8.0 | TC-051, TC-258, TC-259, TC-260, TC-261 | Not Started | Not Run | OK | 2027-04-02 | S3M: theo lịch |
| FR-TAKE-15 | FR | TAKE | Bản ghi được lưu trên máy, tự gửi và gửi lại khi có mạng. Student thấy trạng thái từng bản ghi và số câu chưa có bản ghi khi nộp bài. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-068, T-070 | 2.0 | 13.0 | TC-052, TC-053, TC-262, TC-263, TC-264, TC-265 | Not Started | Not Run | OK | 2027-04-08 | S3M: theo lịch |
| FR-TAKE-16 | FR | TAKE | Phòng thi Writing cho chuyển qua lại giữa Task 1 và Task 2, mỗi task có bộ đếm từ riêng. | MUST | UC-06 | F05 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-075 | 1.0 | 8.0 | TC-060, TC-136 | Not Started | Not Run | OK | 2027-02-02 | S3M: theo lịch |
| FR-GRD-01 | FR | GRD | Bài Reading được chấm tự động ngay khi nộp: đếm số câu đúng và quy đổi ra band theo bảng quy đổi ứng với số câu của đề (mục 1.4). | MUST | UC-08 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-030, T-031, T-035 | 3.0 | 9.0 | TC-025, TC-203, TC-204, TC-205, TC-206 | Not Started | Pass | OK | 2026-12-17 | On plan |
| FR-GRD-02 | FR | GRD | Màn hình chấm Writing chia đôi: bài làm (kèm số từ) bên trái, form chấm bên phải. | MUST | UC-07 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-034 | 1.0 | 2.0 | TC-027, TC-210 | Not Started | Pass | OK | 2026-12-16 | On plan |
| FR-GRD-03 | FR | GRD | Form chấm có 4 tiêu chí TR, CC, LR, GRA; mỗi tiêu chí nhận điểm 0–9 bước 0,5 và một ô nhận xét. | MUST | UC-07 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-033, T-034 | 2.0 | 5.0 | TC-027, TC-210 | Not Started | Pass | OK | 2026-12-16 | On plan |
| FR-GRD-04 | FR | GRD | Band tổng = trung bình 4 tiêu chí, làm tròn theo quy tắc IELTS (.25 lên .5; .75 lên số nguyên kế tiếp). | MUST | UC-07 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Câu hỏi mở 7 trong FRD: đối chiếu cách làm tròn của IDP/BC trước khi chốt unit test | T-033, T-035 | 2.0 | 8.0 | TC-028, TC-210 | Not Started | Pass | OK | 2026-12-17 | On plan |
| FR-GRD-05 | FR | GRD | Teacher lưu nháp hoặc công bố kết quả; Student chỉ thấy điểm Writing sau khi công bố. | MUST | UC-07 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Đã chốt theo API contract v1.1 (FRD §10.2 #4): không sửa điểm Writing sau khi công bố trong MVP | T-033, T-034 | 2.0 | 5.0 | TC-029, TC-211, TC-212, TC-213 | Not Started | Pass | OK | 2026-12-16 | On plan |
| FR-GRD-06 | FR | GRD | Ngay sau khi nộp bài Reading và hệ thống chấm tự động xong (`CR-11`), chính chủ bài làm xem lại bài Reading với đáp án đúng/sai từng câu; bài chưa nộp (`in_progress`) không được truy cập đáp án. Câu Multiple Choice hiện nhãn A, B, C kèm nội dung lựa chọn. | MUST | UC-08 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Cập nhật `CR-11` / `D-18` (30/12/2026); T-058, TC-056 thuộc Sprint 3 (mới) | T-030, T-031, T-058 | 3.0 | 7.0 | TC-026, TC-207, TC-208, TC-209, TC-220 | Not Started | Pass | OK | 2026-12-15 | On plan |
| FR-GRD-07 | FR | GRD | AI gợi ý chấm: Teacher bấm "Gợi ý AI"; hệ thống xử lý mà không chặn thao tác của Teacher, rồi hiển thị band dự kiến cho 4 tiêu chí và danh sách lỗi ngữ pháp/từ vựng kèm trích dẫn. Teacher chấp nhận hoặc sửa, AI không tự công bố điểm. | SHOULD | UC-07 | F06 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-039, T-040 | 2.0 | 5.0 | TC-036, TC-214, TC-215, TC-216, TC-217, TC-218, TC-219 | Not Started | Pass | OK | 2026-12-17 | On plan |
| FR-GRD-08 | FR | GRD | Bài Listening được chấm tự động khi nộp và quy đổi band theo bảng Listening. | MUST | UC-08 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-063 | 1.0 | 3.0 | TC-048 | Not Started | Not Run | OK | 2027-02-25 | S3M: theo lịch |
| FR-GRD-09 | FR | GRD | Sau deadline + 30 giây, Student xem đáp án từng câu, transcript và nghe lại audio. | MUST | UC-08 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-063 | 1.0 | 3.0 | TC-047, TC-049 | Not Started | Not Run | OK | 2027-02-25 | S3M: theo lịch |
| FR-GRD-10 | FR | GRD | Màn hình chấm Speaking chia đôi: câu hỏi và trình phát bên trái, form FC, LR, GRA, P bên phải. | MUST | UC-07 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-071, T-072 | 2.0 | 10.0 | TC-054, TC-266, TC-267 | Not Started | Not Run | OK | 2027-04-19 | S3M: theo lịch |
| FR-GRD-11 | FR | GRD | Teacher lưu nháp hoặc công bố điểm Speaking. Student chỉ thấy điểm, nhận xét và band sau khi công bố. | MUST | UC-07, UC-08 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-071, T-072 | 2.0 | 10.0 | TC-055, TC-268, TC-269, TC-270, TC-271, TC-272 | Not Started | Not Run | OK | 2027-04-19 | S3M: theo lịch |
| FR-GRD-12 | FR | GRD | Màn hình chấm Writing hiện đề bài và số từ tối thiểu cạnh bài làm. | MUST | UC-07 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-058 | 1.0 | 3.0 | TC-056 | Not Started | Pass | OK | 2027-01-05 | S3M: theo lịch |
| FR-GRD-13 | FR | GRD | Teacher chấm riêng Task 1 và Task 2, hệ thống tính band chung có trọng số. | MUST | UC-07 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-074, T-075 | 2.0 | 13.0 | TC-061, TC-221, TC-222 | Not Started | Not Run | OK | 2027-02-02 | S3M: theo lịch |
| FR-GRD-14 | FR | GRD | Màn xem lại hiện passage hoặc transcript, câu hỏi, câu trả lời, đáp án và giải thích. | SHOULD | UC-08 | F06 | Vũ | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | Sprint 3 (mới), CR-10 | T-079 | 1.0 | 5.0 | TC-065, TC-223, TC-224 | Not Started | Not Run | OK |  | S3M: hàng đợi SHOULD |
| FR-DSH-01 | FR | DSH | Trang chủ của Student hiển thị bài sắp đến hạn và buổi học sắp tới. | MUST | UC-09 (đề xuất) | F07 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending | FRD đề xuất thêm UC-09 'Xem trang chủ và thống kê' | T-032 | 1.0 | 1.0 | TC-030, TC-225 | Not Started | Pass | OK | 2026-12-09 | On plan |
| FR-DSH-02 | FR | DSH | Dashboard lớp cho Teacher: tỷ lệ nộp bài và band trung bình của từng bài được giao. | SHOULD | UC-09 (đề xuất) | F07 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-041, T-042 | 2.0 | 3.0 | TC-037, TC-226, TC-227 | Not Started | Pass | OK | 2026-12-18 | On plan |
| FR-DSH-03 | FR | DSH | Biểu đồ đường band Reading và Writing theo thời gian của một học sinh; Teacher và chính học sinh đó xem được. | SHOULD | UC-09 (đề xuất) | F07 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-053 | 1.0 | 3.0 | TC-230, TC-231 | Not Started | Not Run | OK |  | Backlog: ngoài MVP |
| FR-DSH-04 | FR | DSH | Teacher xuất bảng điểm của lớp ra CSV. | SHOULD | UC-09 (đề xuất) | F07 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-041, T-042 | 2.0 | 3.0 | TC-228, TC-229 | Not Started | Pass | OK | 2026-12-18 | On plan |
| FR-NTF-01 | FR | NTF | Thông báo trong ứng dụng (biểu tượng chuông) khi có bài mới được giao hoặc bài Writing đã được công bố điểm. | SHOULD | UC-05, UC-07 (luồng mở rộng, đề xuất) | F08 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-054 | 1.0 | 5.0 | TC-232, TC-233 | Not Started | Not Run | OK |  | Backlog: ngoài MVP |
| FR-NTF-02 | FR | NTF | Nhắc hạn trong ứng dụng khi bài được giao còn dưới 24 giờ mà học sinh chưa nộp. | SHOULD | UC-05, UC-07 (luồng mở rộng, đề xuất) | F08 | Khánh | Đạt mô tả yêu cầu và kịch bản nghiệm thu của use case liên quan | Pending |  | T-054 | 1.0 | 5.0 | TC-234, TC-235 | Not Started | Not Run | OK |  | Backlog: ngoài MVP |
| NFR-REL-01 | NFR | REL | Mỗi thay đổi câu trả lời được lưu trên thiết bị của học sinh trong vòng 1 giây và được đồng bộ lên hệ thống chậm nhất 10 giây sau thay đổi. | MUST | UC-06 | F05 | Quang | Kiểm chứng: E2E: trả lời 5 câu; sau 1 giây bản lưu trên thiết bị có đủ 5 câu, sau 10 giây server có đủ 5 câu. | Pending |  | T-023, T-028, T-029, T-047 | 4.0 | 17.0 | TC-019 | In Progress | Pass | OK | 2026-12-23 | On plan |
| NFR-REL-02 | NFR | REL | Mất mạng khi đang thi thì vẫn làm bài được; giao diện hiện thanh "Đang offline – bài vẫn được lưu trên máy"; có mạng lại thì tự đồng bộ. Câu trả lời làm khi offline chỉ được tính nếu đồng bộ lên server trước thời điểm kết thúc + 30 giây (NFR-TIME-02); khi đang offline và còn dưới 5 phút, thanh thông báo đổi thành cảnh báo "Cần kết nối lại trước khi hết giờ để bài làm được tính". | MUST | UC-06 | F05 | Quang | Kiểm chứng: E2E giả lập mất mạng: trả lời thêm câu 6 đến 10 khi offline; trong vòng 10 giây sau khi có mạng, server có đủ các câu đó. | Pending |  | T-023, T-028, T-036, T-047 | 4.0 | 17.0 | TC-020 | In Progress | Pass | OK | 2026-12-23 | On plan |
| NFR-REL-03 | NFR | REL | Trước khi tải lại hoặc rời trang, hệ thống cố gắng đồng bộ bài làm lên server; khi khôi phục, nếu bản lưu trên thiết bị và bản đã đồng bộ khác nhau, hệ thống giữ, cho từng câu, bản có thời điểm cập nhật muộn hơn (theo NFR-TIME-01, không theo giờ máy) cùng thời gian còn lại theo giờ server. | MUST | UC-06 | F05 | Quang | Kiểm chứng: Unit test cho logic khôi phục và E2E: trả lời 5 câu, tải lại trang, cả 5 câu và đồng hồ còn nguyên (lệch ≤ 2 giây). | Pending | Khôi phục theo CR-08 | T-023, T-028, T-029, T-036, T-047 | 5.0 | 22.0 | TC-021 | In Progress | Pass | OK | 2026-12-23 | On plan |
| NFR-TIME-01 | NFR | TIME | Thời gian làm bài do hệ thống quyết định; thay đổi đồng hồ trên thiết bị của học sinh không làm thay đổi thời gian còn lại hay thời điểm kết thúc. Client không gửi thời gian lên server; thời gian còn lại luôn bằng thời điểm kết thúc trừ giờ server. Thời điểm cập nhật của mỗi câu trả lời do server suy ra từ mốc giờ server cấp khi mở bài cộng thời gian trôi qua theo đồng hồ đơn điệu của trình duyệt, không dùng giờ máy. | MUST | UC-06 | F05 | Quang | Kiểm chứng: Attempt kết thúc lúc 10:40 theo giờ hệ thống; chỉnh giờ máy lùi 30 phút và nộp lúc 10:41: các câu trả lời đổi sau 10:40 bị từ chối. | Pending |  | T-027, T-036, T-047 | 3.0 | 15.0 | TC-015 | Not Started | Pass | OK | 2026-12-23 | On plan |
| NFR-TIME-02 | NFR | TIME | Hệ thống nhận gói câu trả lời đến server trễ tối đa 30 giây sau thời điểm kết thúc (bù độ trễ mạng), nhưng chỉ tính các thay đổi có thời điểm cập nhật (NFR-TIME-01) trước thời điểm kết thúc; giao diện khóa nhập liệu đúng thời điểm kết thúc. Sau mốc thời điểm kết thúc + 30 giây, server từ chối mọi gói mới và tự đóng Attempt bằng bản đã nhận; câu trả lời làm offline chưa đồng bộ trước mốc này không được tính. | MUST | UC-06 | F05 | Quang | Kiểm chứng: Integration test với đồng hồ giả lập: bản đồng bộ cuối lúc 10:35, đóng trình duyệt lúc 10:36; lúc 10:40:30 Attempt được đóng bằng bản lúc 10:35. | Pending |  | T-027, T-047 | 2.0 | 10.0 | TC-023 | Not Started | Pass | OK | 2026-12-23 | On plan |
| NFR-PERF-01 | NFR | PERF | Các thao tác chính (đăng nhập, mở đề, lưu bài, nộp bài) có thời gian phản hồi p95 dưới 500 ms. | MUST | — | F11 | Vũ | Kiểm chứng: Kiểm thử tải. | Pending |  | T-037, T-047 | 2.0 | 5.0 | TC-031 | Not Started | Not Run | OK | 2026-12-23 | On plan |
| NFR-PERF-02 | NFR | PERF | Gợi ý chấm AI không chặn giao diện: Teacher nhận xác nhận đã tiếp nhận yêu cầu trong vòng 300 ms và thấy trạng thái đang xử lý / thành công / thất bại; quá 90 giây tính từ lúc tiếp nhận (gồm cả các lần tự thử lại ở NFR-SEC-04) thì báo thất bại và cho thử lại. | SHOULD | UC-07 | F06 | Khánh | Kiểm chứng: Integration test với dịch vụ AI giả lập. | Pending |  | T-039, T-040 | 2.0 | 5.0 | TC-036 | Not Started | Pass | OK | 2026-12-17 | On plan |
| NFR-PERF-03 | NFR | PERF | Trang làm bài tải xong dưới 2 giây trên mạng 4G. | SHOULD | UC-06 | F05 | Quang | Kiểm chứng: Công cụ đo hiệu năng trang web. | Pending | Chưa có task trong kế hoạch (NFR tab, câu hỏi mở 1) |  | 0.0 | 0.0 | TC-274 | No task | Not Run | GAP: chưa có task (SHOULD) |  | No plan |
| NFR-PERF-04 | NFR | PERF | Các màn hình thống kê và dashboard hiển thị dữ liệu dưới 1 giây. | SHOULD | — | F07 | Khánh | Kiểm chứng: Kiểm thử tải. | Pending |  | T-041, T-053 | 2.0 | 5.0 | TC-037, TC-230 | Not Started | Not Run | OK | 2026-12-17 | On plan |
| NFR-SEC-01 | NFR | SEC | Mật khẩu không bao giờ được lưu hay ghi log ở dạng đọc được (chỉ lưu dạng băm một chiều có salt); phiên đăng nhập hết hạn sau 24 giờ kể từ lúc đăng nhập. Khi Student bấm Bắt đầu làm bài mà phiên còn ít hơn thời lượng làm bài + 30 giây, hệ thống yêu cầu đăng nhập lại trước để phiên không hết hạn giữa giờ thi. | MUST | UC-01 | F01 | Khánh | Kiểm chứng: Kiểm tra dữ liệu lưu trữ không chứa mật khẩu dạng rõ. | Pending |  | T-014, T-037, T-047 | 3.0 | 8.0 | TC-004 | In Progress | Pass | OK | 2026-12-23 | On plan |
| NFR-SEC-02 | NFR | SEC | Dữ liệu đề gửi tới Student trong lúc làm bài (`in_progress`) không chứa đáp án. Với Reading, đáp án và đúng/sai từng câu chỉ trả cho chính chủ sau khi `submitted` và `graded` (`FR-GRD-06`, `CR-11`); Listening vẫn khóa đến sau deadline + 30 giây (`FR-GRD-09`, `NFR-TIME-02`). | MUST | UC-06, UC-08 | F06 | Khánh | Kiểm chứng: Kiểm tra dữ liệu hệ thống trả về khi đang làm bài, với người ngoài và sau khi chủ bài nộp Reading (và trước/sau deadline cho Listening). | Pending | Cập nhật `CR-11` / `D-18` (30/12/2026) | T-030, T-037, T-047 | 3.0 | 7.0 | TC-026, TC-047, TC-224 | Not Started | Not Run | OK | 2026-12-23 | On plan |
| NFR-SEC-03 | NFR | SEC | Thông tin bí mật (khóa dịch vụ AI, thông tin truy cập cơ sở dữ liệu, khóa ký phiên đăng nhập) không xuất hiện trong mã nguồn hay kho mã. | MUST | — | F09 | Vũ | Kiểm chứng: Công cụ quét bí mật chạy tự động trên mọi Pull Request. | Pending |  | T-012, T-037, T-047 | 3.0 | 8.0 | TC-032 | In Progress | Pass | OK | 2026-12-23 | OVERDUE |
| NFR-SEC-04 | NFR | SEC | Kết quả từ dịch vụ AI được kiểm tra đúng định dạng và miền giá trị (band 0–9, bước 0,5) trước khi hiển thị; kết quả không hợp lệ được tự thử lại tối đa 2 lần rồi báo lỗi. | SHOULD | UC-07 | F06 | Khánh | Kiểm chứng: Unit test với kết quả sai định dạng. | Pending |  | T-039 | 1.0 | 3.0 | TC-036 | Not Started | Pass | OK | 2026-12-16 | On plan |
| NFR-USA-01 | NFR | USA | Giao diện thi giống bố cục IELTS on Computer: thanh trên cùng có tên thí sinh và đồng hồ, thanh điều hướng câu ở dưới, font không chân. | MUST | UC-06 | F05 | Quang | Kiểm chứng: Review UI so với ảnh chụp tham chiếu. | Pending |  | T-013, T-022, T-047 | 3.0 | 15.0 | TC-024 | In Progress | Not Run | OK | 2026-12-23 | On plan |
| NFR-USA-02 | NFR | USA | Giao diện đạt chuẩn tương phản màu WCAG AA và mọi nút đều có nhãn cho trình đọc màn hình. | SHOULD | — | F09 | Vũ | Kiểm chứng: Công cụ kiểm tra accessibility. | Pending | Chưa có task trong kế hoạch (NFR tab, câu hỏi mở 1) |  | 0.0 | 0.0 | TC-275 | No task | Not Run | GAP: chưa có task (SHOULD) |  | No plan |
| NFR-MNT-01 | NFR | MNT | Phần xử lý nghiệp vụ có độ bao phủ test từ 60% trở lên; mọi thay đổi mã được kiểm thử tự động và có ít nhất 1 người review trước khi hợp nhất. | MUST | — | F09 | Vũ | Kiểm chứng: Báo cáo coverage và lịch sử review. | Pending |  | T-012, T-024, T-035, T-047 | 4.0 | 15.0 | TC-033 | In Progress | Not Run | OK | 2026-12-23 | OVERDUE |
| NFR-MNT-02 | NFR | MNT | Có tài liệu mô tả giao diện lập trình (API) của hệ thống, luôn khớp với bản đang triển khai. | MUST | — | F09 | Vũ | Kiểm chứng: Đối chiếu tài liệu với bản deploy. | Pending |  | T-010, T-047, T-049 | 3.0 | 8.0 | TC-034 | In Progress | Not Run | OK | 2026-12-24 | On plan |
| NFR-DEP-01 | NFR | DEP | Ứng dụng truy cập được qua URL công khai; có script tạo dữ liệu demo (1 giáo viên, 2 lớp, 15 học sinh, 3 đề). | MUST | — | F09 | Vũ | Kiểm chứng: Chạy script trên môi trường mới. | Pending |  | T-038, T-046, T-047 | 3.0 | 7.0 | TC-035 | Not Started | Not Run | OK | 2026-12-23 | On plan |
| NFR-REL-04 | NFR | REL | Bản ghi đang thu được lưu trên máy theo từng khúc tối đa 5 giây. Đóng tab hoặc tải lại trang làm mất nhiều nhất 5 giây cuối. | MUST | UC-06 | F05 | Vũ | Kiểm chứng: E2E: thu 20 giây, tải lại trang, bản khôi phục dài ít nhất 15 giây. | Pending | Sprint 3 (mới), CR-10 | T-070, T-073 | 2.0 | 13.0 | TC-262 | Not Started | Not Run | OK | 2027-04-27 | S3M: theo lịch |
| NFR-REL-05 | NFR | REL | Sau khi audio đã tải xong, mất mạng không làm gián đoạn việc nghe và trả lời. | MUST | UC-06 | F05 | Vũ | Kiểm chứng: E2E: ngắt mạng giữa part, audio phát tới hết part. | Pending | Sprint 3 (mới), CR-10 | T-065, T-073 | 2.0 | 16.0 | TC-252 | Not Started | Not Run | OK | 2027-04-27 | S3M: theo lịch |
| NFR-TIME-03 | NFR | TIME | Server nhận file bản ghi tối đa 15 phút sau giờ kết thúc, chỉ với bản ghi đã đăng ký trước giờ kết thúc + 30 giây. | MUST | UC-06 | F05 | Vũ | Kiểm chứng: Integration với đồng hồ giả lập: file tới phút 14 được nhận, phút 16 bị từ chối. | Pending | Sprint 3 (mới), CR-10 | T-068 | 1.0 | 8.0 | TC-053, TC-261, TC-263, TC-264 | Not Started | Not Run | OK | 2027-03-26 | S3M: theo lịch |
| NFR-SEC-05 | NFR | SEC | Audio, hình và bản ghi không truy cập công khai được. Link có hạn tối đa 10 phút và chỉ cấp sau khi kiểm tra quyền. | MUST | UC-04, UC-06, UC-07, UC-08 | F05 | Vũ | Kiểm chứng: Security test: người ngoài lớp bị từ chối; link hết hạn không mở được. | Pending | Sprint 3 (mới), CR-10 | T-059 | 1.0 | 8.0 | TC-041, TC-236, TC-276 | Not Started | Not Run | OK | 2027-01-20 | S3M: theo lịch |
| NFR-SEC-06 | NFR | SEC | Server kiểm tra loại và dung lượng thật của file: audio đề tối đa 50 MB, hình tối đa 5 MB, bản ghi tối đa 10 MB mỗi câu. | MUST | UC-04, UC-06 | F03 | Vũ | Kiểm chứng: Integration: đổi đuôi file PDF thành MP3 vẫn bị từ chối. | Pending | Sprint 3 (mới), CR-10 | T-059 | 1.0 | 8.0 | TC-238 | Not Started | Not Run | OK | 2027-01-20 | S3M: theo lịch |
| NFR-SEC-07 | NFR | SEC | Bản ghi Speaking tự xóa sau 90 ngày kể từ khi công bố điểm. | SHOULD | UC-06, UC-07 | F05 | Vũ | Kiểm chứng: Integration với đồng hồ giả lập. | Pending | Sprint 3 (mới), CR-10 | T-081 | 1.0 | 3.0 | TC-066 | Not Started | Not Run | OK |  | S3M: hàng đợi SHOULD |
| NFR-USA-03 | NFR | USA | Thu âm chạy trên Chrome, Edge và Firefox bản mới nhất. Trình duyệt không hỗ trợ được báo trước khi bắt đầu lượt làm. | MUST | UC-06 | F05 | Vũ | Kiểm chứng: Thử tay với micro thật trên 3 trình duyệt. | Pending | Sprint 3 (mới), CR-10 | T-060, T-073 | 2.0 | 11.0 | TC-050, TC-058, TC-256 | Not Started | Not Run | OK | 2027-04-27 | S3M: theo lịch |
| NFR-PERF-05 | NFR | PERF | Audio của đề Listening 30 phút tải xong trong 20 giây với mạng 10 Mbps. | SHOULD | UC-06 | F05 | Vũ | Kiểm chứng: Đo với audio 64 kbps, khoảng 14 MB. | Pending | Sprint 3 (mới), CR-10 | T-065 | 1.0 | 8.0 | TC-059 | Not Started | Not Run | OK | 2027-03-09 | S3M: theo lịch |

## Ánh xạ Use Case và Business Rule

> Phần này chỉ có trong repo, không đồng bộ từ Google Sheet; khi đồng bộ lại phải giữ nguyên. `scripts/check-traceability.mjs` kiểm tra hai bảng trong CI.

UC của mỗi BR lấy từ cột "Nguồn tham chiếu" trong [`business-rules.md`](../requirements/business-rules.md) và từ các User Story có dẫn BR đó trong [`user-stories.md`](../requirements/user-stories.md). UC bổ sung ngoài hai nguồn này có lý do ở cột Ghi chú. UC-09 mới là đề xuất, chưa có trong `use-case-specification.md`.

### UC → BR

| UC | Tên | Business Rule |
| --- | --- | --- |
| UC-01 | Đăng ký / đăng nhập | BR-AUTH-01, BR-AUTH-02, BR-AUTH-03, BR-AUTH-04, BR-AUTH-05, BR-AUTH-06, BR-AUTH-07 |
| UC-02 | Quản lý lớp và buổi học | BR-CLS-01, BR-CLS-02, BR-CLS-03, BR-CLS-06, BR-CLS-07, BR-CLS-09 |
| UC-03 | Tham gia lớp bằng mã | BR-CLS-04, BR-CLS-05, BR-CLS-08 |
| UC-04 | Soạn đề 4 kỹ năng | BR-EXM-01, BR-EXM-02, BR-EXM-03, BR-EXM-04, BR-EXM-05, BR-EXM-06, BR-EXM-07, BR-EXM-08, BR-EXM-09, BR-EXM-10, BR-EXM-11, BR-EXM-12, BR-EXM-13, BR-MED-01 |
| UC-05 | Giao bài cho lớp | BR-EXM-07, BR-ASG-01, BR-ASG-02, BR-ASG-03, BR-ASG-04, BR-ASG-05, BR-ASG-06, BR-ASG-07, BR-ASG-08, BR-ASG-09, BR-ASG-10, BR-ASG-11, BR-NTF-01 |
| UC-06 | Làm bài thi | BR-AUTH-05, BR-EXM-12, BR-ASG-03, BR-ASG-04, BR-ASG-05, BR-ASG-11, BR-TAKE-01, BR-TAKE-02, BR-TAKE-03, BR-TAKE-04, BR-TAKE-05, BR-TAKE-06, BR-TAKE-07, BR-TAKE-08, BR-TAKE-09, BR-TAKE-10, BR-TAKE-11, BR-TAKE-12, BR-TAKE-13, BR-TAKE-14, BR-TAKE-15, BR-MED-01, BR-MED-03 |
| UC-07 | Chấm Writing và Speaking theo rubric | BR-AUTH-08, BR-TAKE-15, BR-GRD-03, BR-GRD-04, BR-GRD-05, BR-GRD-06, BR-GRD-09, BR-GRD-10, BR-GRD-11, BR-GRD-12, BR-NTF-01, BR-MED-01, BR-MED-02, BR-MED-03 |
| UC-08 | Xem kết quả và đáp án | BR-TAKE-15, BR-GRD-01, BR-GRD-02, BR-GRD-07, BR-GRD-08, BR-GRD-10, BR-GRD-11, BR-MED-01, BR-MED-02 |
| UC-09 | Trang chủ và thống kê (đề xuất) | BR-DSH-01, BR-DSH-02, BR-DSH-03, BR-DSH-04 |

BR-AUTH-07 (phân quyền và quyền sở hữu) xếp ở UC-01 nhưng áp dụng cho mọi UC có truy cập dữ liệu.

### BR → UC

Cột User Story là các story dẫn BR đó ở dòng "Ràng buộc & Truy vết"; `—` là chưa có story nào dẫn. Từ User Story tìm tiếp AC trong `user-stories.md`, rồi TC trong [`testing-and-quality.md`](testing-and-quality.md).

| BR | Quy tắc | UC | User Story | Ghi chú |
| --- | --- | --- | --- | --- |
| BR-AUTH-01 | Đăng ký tài khoản | UC-01 | US-AUTH-01 |  |
| BR-AUTH-02 | Luồng sau khi đăng ký hợp lệ | UC-01 | US-AUTH-01 |  |
| BR-AUTH-03 | Xử lý lỗi đăng ký | UC-01 | US-AUTH-01 |  |
| BR-AUTH-04 | Bảo mật mật khẩu | UC-01 | US-AUTH-01 |  |
| BR-AUTH-05 | Phiên đăng nhập & Đăng xuất | UC-01, UC-06 | US-AUTH-02 | UC-06: kiểm tra phiên còn đủ thời gian khi Bắt đầu (AC5-US-TAKE-01) |
| BR-AUTH-06 | Thông báo lỗi đăng nhập | UC-01 | US-AUTH-02 |  |
| BR-AUTH-07 | Kiểm tra phân quyền & quyền sở hữu ở Server | UC-01 | US-AUTH-03 | Dùng chung: áp dụng cho mọi UC có truy cập dữ liệu |
| BR-AUTH-08 | Vai trò hệ thống ngoài (Dịch vụ AI) | UC-07 | US-GRD-05 | Theo FR-GRD-07 |
| BR-CLS-01 | Thông tin & Sở hữu lớp học | UC-02 | US-CLS-01 |  |
| BR-CLS-02 | Lưu trữ thay cho xóa lớp | UC-02 | US-CLS-01 |  |
| BR-CLS-03 | Mã tham gia lớp 6 ký tự | UC-02 | US-CLS-02 |  |
| BR-CLS-04 | Quy trình Student tham gia lớp | UC-03 | US-CLS-03 |  |
| BR-CLS-05 | Ngoại lệ khi nhập mã lớp | UC-03 | US-CLS-03 |  |
| BR-CLS-06 | Xóa học sinh khỏi lớp | UC-02 | US-CLS-04 |  |
| BR-CLS-07 | Lịch buổi học & Link phòng họp | UC-02 | US-CLS-05 |  |
| BR-CLS-08 | Xem lịch học | UC-03 | US-CLS-06 |  |
| BR-CLS-09 | Nhận xét sau buổi học | UC-02 | US-CLS-07 |  |
| BR-EXM-01 | Cấu trúc đề Reading | UC-04 | US-EXM-01 |  |
| BR-EXM-02 | Đánh số câu liên tục | UC-04 | US-EXM-03 |  |
| BR-EXM-03 | Kế thừa dạng câu & Chuyển đổi dạng câu | UC-04 | US-EXM-02 |  |
| BR-EXM-04 | Ràng buộc theo Dạng câu hỏi Reading | UC-04 | US-EXM-02, US-EXM-06 |  |
| BR-EXM-05 | Cấu trúc đề Writing Task 2 | UC-04 | US-EXM-04 |  |
| BR-EXM-06 | Trạng thái Nháp & Điều kiện Xuất bản | UC-04 | US-EXM-05 |  |
| BR-EXM-07 | Khóa đề đã giao | UC-04, UC-05 | US-EXM-05 |  |
| BR-EXM-08 | Cấu trúc đề Listening | UC-04 | US-EXM-07 |  |
| BR-EXM-09 | File audio | UC-04 | US-EXM-07 |  |
| BR-EXM-10 | Cấu trúc đề Speaking | UC-04 | US-EXM-08 |  |
| BR-EXM-11 | Điều kiện xuất bản | UC-04 | US-EXM-07, US-EXM-08 |  |
| BR-EXM-12 | Đề Writing hai task | UC-04, UC-06 | US-EXM-09 |  |
| BR-EXM-13 | Dạng câu mới | UC-04 | US-EXM-10 |  |
| BR-ASG-01 | Điều kiện giao bài | UC-05 | US-ASG-01 |  |
| BR-ASG-02 | Ràng buộc thời gian của Assignment | UC-05 | US-ASG-01 |  |
| BR-ASG-03 | Giới hạn lượt làm bài | UC-05, UC-06 | US-ASG-02, US-TAKE-01 |  |
| BR-ASG-04 | Kiểm soát cổng mở/đóng bài | UC-05, UC-06 | US-ASG-02 |  |
| BR-ASG-05 | Công thức tính thời điểm kết thúc lượt làm (end\_at) | UC-05, UC-06 | US-TAKE-01 |  |
| BR-ASG-06 | Trạng thái bài được giao hiển thị cho Student | UC-05 | US-ASG-03 |  |
| BR-ASG-07 | Học sinh tham gia lớp muộn | UC-05 | US-ASG-02 |  |
| BR-ASG-08 | Theo dõi danh sách nộp bài | UC-05 | US-ASG-04 |  |
| BR-ASG-09 | Thời lượng tối thiểu | UC-05 | US-ASG-05 |  |
| BR-ASG-10 | Trạng thái | UC-05 | US-ASG-05 |  |
| BR-ASG-11 | Bắt đầu sát deadline | UC-05, UC-06 | US-ASG-05 | Theo FR-ASG-05, FR-TAKE-01 |
| BR-TAKE-01 | Giao diện & Công cụ phòng thi | UC-06 | US-TAKE-02, US-TAKE-03, US-TAKE-04 |  |
| BR-TAKE-02 | Tính toàn vẹn thời gian (Server Authority) | UC-06 | US-TAKE-01, US-TAKE-04 |  |
| BR-TAKE-03 | Tự lưu & Làm bài khi mất mạng | UC-06 | US-TAKE-05 |  |
| BR-TAKE-04 | Xử lý khi tải lại trang hoặc mở máy khác trong lúc Attempt còn hạn | UC-06 | US-TAKE-06 |  |
| BR-TAKE-05 | Nộp bài chủ động | UC-06 | US-TAKE-07 |  |
| BR-TAKE-06 | Hết giờ, Thời gian ân hạn 30 giây & Tự đóng Attempt | UC-06 | US-TAKE-08 |  |
| BR-TAKE-07 | Chống lộ đáp án trong đề thi | UC-06 | US-TAKE-01 |  |
| BR-TAKE-08 | Chuẩn bị nghe | UC-06 | US-TAKE-09 |  |
| BR-TAKE-09 | Nghe một lần | UC-06 | US-TAKE-10 |  |
| BR-TAKE-10 | Tải lại trang khi đang nghe | UC-06 | US-TAKE-10 |  |
| BR-TAKE-11 | Chuẩn bị nói | UC-06 | US-TAKE-11 |  |
| BR-TAKE-12 | Nhịp thu âm | UC-06 | US-TAKE-12 |  |
| BR-TAKE-13 | Gửi bản ghi | UC-06 | US-TAKE-13 |  |
| BR-TAKE-14 | Bản ghi đến muộn | UC-06 | US-TAKE-13 |  |
| BR-TAKE-15 | Thiếu bản ghi | UC-06, UC-07, UC-08 | US-TAKE-13, US-GRD-07, US-GRD-08 | Theo FR-TAKE-15, FR-GRD-10 |
| BR-GRD-01 | Chấm tự động Reading | UC-08 | US-GRD-01 |  |
| BR-GRD-02 | Kiểm soát hiển thị đáp án Reading | UC-08 | US-GRD-02 |  |
| BR-GRD-03 | Chấm Writing theo Rubric 4 tiêu chí | UC-07 | US-GRD-03 |  |
| BR-GRD-04 | Quy tắc làm tròn Band tổng Writing | UC-07 | US-GRD-03 |  |
| BR-GRD-05 | Lưu nháp & Công bố điểm Writing | UC-07 | US-GRD-04 |  |
| BR-GRD-06 | Gợi ý chấm Writing bằng AI | UC-07 | US-GRD-05 |  |
| BR-GRD-07 | Chấm Listening | UC-08 | US-GRD-06 |  |
| BR-GRD-08 | Xem lại Listening | UC-08 | US-GRD-06 |  |
| BR-GRD-09 | Rubric Speaking | UC-07 | US-GRD-07 |  |
| BR-GRD-10 | Band Speaking | UC-07, UC-08 | US-GRD-07, US-GRD-08 |  |
| BR-GRD-11 | Nháp và công bố Speaking | UC-07, UC-08 | US-GRD-07, US-GRD-08 |  |
| BR-GRD-12 | Writing hai task | UC-07 | US-GRD-10 | Theo FR-GRD-13 |
| BR-DSH-01 | Trang chủ Student | UC-09 | US-DSH-01 |  |
| BR-DSH-02 | Dashboard lớp & Xuất CSV cho Teacher | UC-09 | US-DSH-02, US-DSH-03 |  |
| BR-DSH-03 | Biểu đồ tiến bộ cá nhân | UC-09 | US-DSH-04 |  |
| BR-DSH-04 | Hiệu năng thống kê | UC-09 | US-DSH-02 | Theo nhóm yêu cầu DSH |
| BR-NTF-01 | Thông báo trong ứng dụng | UC-05, UC-07 | US-NTF-01, US-NTF-02 |  |
| BR-MED-01 | File riêng tư | UC-04, UC-06, UC-07, UC-08 | US-EXM-07, US-GRD-08 | Theo NFR-SEC-05 |
| BR-MED-02 | Ai được nghe bản ghi | UC-07, UC-08 | US-GRD-08 | Teacher nghe khi chấm, Student nghe khi xem kết quả |
| BR-MED-03 | Thông báo và lưu trữ | UC-06, UC-07 | US-TAKE-11 | Theo FR-TAKE-13, NFR-SEC-07 |

<!-- BEGIN AC-TC: sinh tự động, không sửa tay. Chạy: node scripts/generate-ac-tc-table.mjs -->

## Ánh xạ User Story, AC và TC

> Phần này chỉ có trong repo, không đồng bộ từ Google Sheet; khi đồng bộ lại phải giữ nguyên.

Muốn biết một AC có những TC nào, tìm mã AC (ví dụ `AC3-US-CLS-01`) trong phần này. Mỗi dòng là một TC; một AC có nhiều TC thì có nhiều dòng liền nhau.

Bảng được sinh từ [`user-stories.md`](../requirements/user-stories.md), [`testing-and-quality.md`](testing-and-quality.md) và [`traceability.json`](traceability.json). Sửa ở ba file đó rồi chạy `node scripts/generate-ac-tc-table.mjs`; CI báo lỗi nếu bảng bị cũ.

Hiện có 56 User Story, 179 AC có mã, 265 TC gắn AC và 11 TC không gắn AC (mục cuối của phần này).

### US-AUTH-01 – Đăng ký tài khoản theo vai trò

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-001 | Đăng ký vai trò Teacher với email mới | Tạo tài khoản, tự đăng nhập, vào trang chủ Teacher | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts) |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-004 | Kiểm tra dữ liệu lưu trữ, log và thời hạn phiên | Không có mật khẩu dạng rõ; phiên hết hạn sau 24 giờ | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[grading-security.integration.test.ts](../../backend/src/modules/grading/__tests__/grading-security.integration.test.ts) |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-070 | Đăng ký vai trò Student | Tạo tài khoản, vào trang chủ Student | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-071 | Email đã tồn tại, khác chữ hoa/thường | Từ chối, lỗi ở ô email, giữ các ô khác trừ mật khẩu | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-072 | Mật khẩu 7 ký tự | Từ chối, lỗi ở ô mật khẩu | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-073 | Bỏ trống ô bắt buộc | Lỗi ở từng ô, không gửi yêu cầu | [US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |

### US-AUTH-02 – Đăng nhập, đăng xuất và hết hạn phiên 24 giờ

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-02 | Đăng nhập và đăng xuất | TC-002 | Đăng xuất rồi mở trang cần đăng nhập | Phiên kết thúc, về trang đăng nhập | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC1-US-AUTH-02 | Đăng nhập và đăng xuất | TC-074 | Đăng nhập đúng email và mật khẩu | Vào trang chủ đúng vai trò | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC2-US-AUTH-02 | Sai thông tin đăng nhập | TC-075 | Sai mật khẩu hoặc email không tồn tại | Cùng một thông báo lỗi chung | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC3-US-AUTH-02 | Phiên hết hạn sau 24 giờ | TC-003 | Gọi API khi phiên quá 24 giờ, đã thu hồi hoặc không có phiên | Bị từ chối (401) | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[US-AUTH-02-classroom-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-02-classroom-session.test.ts) |
| AC3-US-AUTH-02 | Phiên hết hạn sau 24 giờ | TC-076 | Phiên hết hạn khi đang thi | Yêu cầu đăng nhập lại, bản nháp trên máy còn nguyên | [US-AUTH-02-session-expired-in-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-session-expired-in-exam.test.tsx)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC4-US-AUTH-02 | Đăng xuất khi còn bài chưa đồng bộ | TC-077 | Đăng xuất khi có mạng và còn thay đổi | Đồng bộ trước, rồi xóa bản nháp | [US-AUTH-02-logout-drafts.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-logout-drafts.test.tsx)<br>[logoutDrafts.test.ts](../../frontend/src/features/exam-room/__tests__/logoutDrafts.test.ts) |
| AC4-US-AUTH-02 | Đăng xuất khi còn bài chưa đồng bộ | TC-078 | Đồng bộ không được | Hỏi xác nhận; Hủy thì giữ bản nháp, Đồng ý thì đăng xuất và xóa | [US-AUTH-02-logout-drafts.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-logout-drafts.test.tsx) |

### US-AUTH-03 – Kiểm tra vai trò và quyền sở hữu tại server

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-03 | Student gọi API trái phép | TC-079 | Student gọi API chỉ dành cho Teacher | 403, không có dữ liệu | [US-AUTH-03-role-check.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-03-role-check.test.ts)<br>[US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts)<br>[US-AUTH-03-exam-access.test.ts](../../backend/src/modules/exam/__tests__/UC-01-auth/US-AUTH-03-exam-access.test.ts)<br>[US-AUTH-03-route-guard.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-03-route-guard.test.tsx) |
| AC1-US-AUTH-03 | Student gọi API trái phép | TC-080 | Student mở lớp, bài giao hoặc lượt làm không thuộc mình | 404, không có dữ liệu | [US-AUTH-03-assignment-access.test.ts](../../backend/src/modules/assignment/__tests__/UC-01-auth/US-AUTH-03-assignment-access.test.ts)<br>[US-AUTH-03-attempt-access.test.ts](../../backend/src/modules/attempt/__tests__/UC-01-auth/US-AUTH-03-attempt-access.test.ts)<br>[US-AUTH-03-sync-access.test.ts](../../backend/src/modules/attempt/__tests__/UC-01-auth/US-AUTH-03-sync-access.test.ts)<br>[US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts) |
| AC2-US-AUTH-03 | Teacher truy cập lớp của Teacher khác | TC-081 | Teacher khác sửa, lưu trữ hoặc đổi mã lớp | Bị từ chối | [US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts) |
| AC2-US-AUTH-03 | Teacher truy cập lớp của Teacher khác | TC-082 | Teacher khác mở đề, bài giao, danh sách nộp hoặc chấm bài | Bị từ chối | [US-AUTH-03-assignment-access.test.ts](../../backend/src/modules/assignment/__tests__/UC-01-auth/US-AUTH-03-assignment-access.test.ts)<br>[US-AUTH-03-exam-access.test.ts](../../backend/src/modules/exam/__tests__/UC-01-auth/US-AUTH-03-exam-access.test.ts)<br>[US-AUTH-03-grading-access.test.ts](../../backend/src/modules/grading/__tests__/UC-01-auth/US-AUTH-03-grading-access.test.ts)<br>[US-AUTH-03-ai-access.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-01-auth/US-AUTH-03-ai-access.test.ts) |

### US-AUTH-04 – Xem trang giới thiệu rồi đăng ký hoặc đăng nhập

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-04 | Mở form | TC-067 | Bấm Đăng nhập hoặc Tạo tài khoản | Form mở trên trang, con trỏ ở ô đầu | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC2-US-AUTH-04 | Đóng form | TC-083 | Đóng bằng nút, Esc hoặc Back | Vẫn ở trang giới thiệu | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC3-US-AUTH-04 | Chọn sẵn vai trò | TC-084 | Vào từ "Tạo tài khoản giáo viên" | Teacher được chọn sẵn | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC4-US-AUTH-04 | Giữ đường về phòng thi | TC-068 | Student hết phiên khi đang thi, chuyển qua lại giữa hai form, đóng rồi mở lại | Đường dẫn quay về đúng bài thi vẫn được giữ | [US-AUTH-04-return-to-exam.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-04-return-to-exam.test.tsx)<br>[roleHome.test.ts](../../frontend/src/features/auth/__tests__/roleHome.test.ts)<br>[US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC5-US-AUTH-04 | Tính năng chưa có | TC-069 | Xem phần có ảnh của tính năng chưa có | Có nhãn "Sắp có" | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC6-US-AUTH-04 | Mở thẳng địa chỉ form | TC-085 | Mở thẳng địa chỉ đăng nhập hoặc đăng ký | Form hiện sẵn | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC7-US-AUTH-04 | Đã đăng nhập | TC-086 | Người đã đăng nhập mở trang giới thiệu | Về trang chủ theo vai trò | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC8-US-AUTH-04 | Không nhắc gợi ý AI khi đang tắt | TC-087 | Đọc toàn trang, kể cả tab ẩn | Không có nội dung gợi ý AI | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC9-US-AUTH-04 | Một tên sản phẩm | TC-088 | So tên ở trang giới thiệu và trong app | Cùng là "IELTS Prep" | [App.test.tsx](../../frontend/src/App.test.tsx) |
| AC10-US-AUTH-04 | Xem trên điện thoại | TC-089 | Mở ở 375 px, cuộn và đăng ký | Không cuộn ngang, bấm được mọi ô | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts) |

### US-CLS-01 – Tạo, sửa và lưu trữ (Archive) lớp học

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-01 | Tạo và sửa lớp | TC-005 | Tạo lớp với đủ thông tin | Lớp có mã tham gia 6 ký tự | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[join-code.unit.test.ts](../../backend/src/modules/classroom/__tests__/join-code.unit.test.ts)<br>[US-CLS-01-class-pages.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-pages.test.tsx) |
| AC1-US-CLS-01 | Tạo và sửa lớp | TC-090 | Sửa mô tả và band mục tiêu | Lưu thông tin mới | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-form.test.tsx) |
| AC2-US-CLS-01 | Lưu trữ lớp | TC-091 | Lưu trữ lớp đã có bài nộp | Lớp ẩn với học sinh, mã hết hiệu lực, bài làm và kết quả cũ vẫn xem được | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts)<br>[US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC3-US-CLS-01 | Chặn lưu trữ khi còn bài mở | TC-092 | Lưu trữ khi còn lượt làm chưa đóng | Từ chối | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts)<br>[US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC3-US-CLS-01 | Chặn lưu trữ khi còn bài mở | TC-093 | Lưu trữ khi còn bài chưa qua deadline | Từ chối | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-094 | Sửa lớp đã lưu trữ | Từ chối | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-pages.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-pages.test.tsx) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-095 | Tạo buổi học cho lớp đã lưu trữ | Từ chối | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-273 | Bắt đầu làm bài khi lớp đã lưu trữ | Từ chối, không tạo lượt làm | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts) |
| AC5-US-CLS-01 | Dữ liệu lớp không hợp lệ | TC-096 | Bỏ trống tên hoặc nhập band 6.3 | Lỗi tại ô, giữ dữ liệu đã nhập | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-form.test.tsx) |

### US-CLS-02 – Quản lý và tạo lại mã tham gia 6 ký tự

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-02 | Tạo lại mã tham gia | TC-097 | Tạo mã mới | Mã mới khác mã cũ, học sinh cũ vẫn ở trong lớp | [US-CLS-02-regenerate-code.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-02-regenerate-code.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts)<br>[US-CLS-02-regenerate-code.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-02-regenerate-code.test.tsx) |

### US-CLS-03 – Tham gia nhiều lớp bằng mã 6 ký tự

Use Case: UC-03

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-006 | Nhập mã đúng, xem tên lớp và giáo viên, xác nhận | Vào lớp | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-098 | Đang học một lớp, tham gia lớp thứ hai | Thấy cả hai lớp | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts) |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-099 | Từng bị xóa khỏi lớp, nhập lại mã hợp lệ | Ghi danh cũ được kích hoạt lại | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts) |
| AC2-US-CLS-03 | Mã sai hoặc đã đổi | TC-100 | Nhập mã không tồn tại | Báo mã không hợp lệ, không ghi danh | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |
| AC2-US-CLS-03 | Mã sai hoặc đã đổi | TC-101 | Nhập mã cũ đã bị thay | Báo mã không hợp lệ, không ghi danh | [UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts) |
| AC3-US-CLS-03 | Đã ở trong lớp | TC-102 | Nhập lại mã của lớp đang học | Mở trang lớp, không tạo ghi danh thứ hai | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |

### US-CLS-04 – Xem danh sách học sinh và xóa học sinh khỏi lớp

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-103 | Xóa Student B và xác nhận | B không còn trong danh sách | [US-CLS-04-enrollment-race.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-enrollment-race.test.ts)<br>[US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts)<br>[US-CLS-04-remove-student.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.tsx) |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-104 | Student B mở lại lớp đã bị xóa | Không còn thấy lớp, bài và lịch | [US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts) |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-105 | Teacher xem danh sách nộp sau khi xóa | Vẫn còn điểm và bài cũ của B | [US-CLS-04-submission-history.test.ts](../../backend/src/modules/assignment/__tests__/UC-02-manage-class/US-CLS-04-submission-history.test.ts) |
| AC2-US-CLS-04 | Chặn xóa khi đang thi | TC-106 | Xóa học sinh có bài đang làm | Từ chối, danh sách giữ nguyên | [US-CLS-04-enrollment-race.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-enrollment-race.test.ts)<br>[US-CLS-04-open-attempt-guard.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-open-attempt-guard.test.ts)<br>[US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts)<br>[US-CLS-04-remove-student.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.tsx) |

### US-CLS-05 – Tạo lịch buổi học kèm link phòng học trực tuyến

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-05 | Tạo buổi học hợp lệ | TC-107 | Tạo buổi 19:00–21:00 với link Meet | Buổi học hiện trong lịch lớp | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[US-CLS-05-class-schedule.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-class-schedule.test.tsx) |
| AC2-US-CLS-05 | Dữ liệu buổi học không hợp lệ | TC-007 | Giờ kết thúc không sau giờ bắt đầu | Không lưu, lỗi ở ô giờ kết thúc | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-05-session-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-session-form.test.tsx) |
| AC2-US-CLS-05 | Dữ liệu buổi học không hợp lệ | TC-108 | Link không phải URL hợp lệ | Không lưu, lỗi ở ô link | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[US-CLS-05-session-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-session-form.test.tsx) |

### US-CLS-06 – Xem lịch buổi học sắp tới và mở link phòng học

Use Case: UC-03

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-06 | Xem lịch đa lớp | TC-109 | Student học 2 lớp mở Lịch học | Thấy buổi của cả hai lớp theo thứ tự thời gian, không thấy lớp khác | [US-CLS-06-upcoming-sessions.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.ts)<br>[UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-06-schedule-page.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-schedule-page.test.tsx)<br>[US-CLS-06-upcoming-sessions.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.tsx) |
| AC1-US-CLS-06 | Xem lịch đa lớp | TC-110 | Bấm link phòng học | Mở đúng link Meet/Zoom | [UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-06-upcoming-sessions.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.tsx) |

### US-CLS-07 – Viết và xem nhận xét riêng sau buổi học

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-07 | Ghi nhận xét buổi học | TC-111 | Buổi học đã kết thúc, Teacher viết nhận xét cho A | A xem được | Chưa có test |
| AC2-US-CLS-07 | Giữ riêng tư nhận xét | TC-112 | Student B gọi API xem nhận xét của A | Bị từ chối | Chưa có test |
| AC3-US-CLS-07 | Buổi học chưa kết thúc | TC-113 | Viết nhận xét trước khi buổi học kết thúc | Bị chặn | Chưa có test |

### US-EXM-01 – Tạo đề Reading với 1–3 passage và nhóm câu hỏi

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-01 | Dán passage và tạo nhóm câu | TC-114 | Tạo đề, dán passage nhiều đoạn và thêm nhóm câu | Giữ ngắt dòng, đúng thứ tự | [US-EXM-01-reading-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-01-reading-exam.test.ts) |
| AC2-US-EXM-01 | Quá 3 passage | TC-115 | Thêm passage thứ 4 | Không cho thêm, dữ liệu đã nhập giữ nguyên | [US-EXM-01-reading-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-01-reading-exam.test.ts)<br>[US-EXM-01-passage-limit.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-01-passage-limit.test.tsx) |

### US-EXM-02 – Soạn câu hỏi Reading với form động theo 3 dạng câu

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-008 | Chọn TFNG/YNNG | Hiện nhận định, biến thể và 3 đáp án | [UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-116 | Soạn Multiple Choice | Hiện các lựa chọn và một đáp án đúng | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-117 | Soạn câu Điền từ | Hiện chỗ trống, giới hạn từ và danh sách đáp án | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC2-US-EXM-02 | Kế thừa dạng câu và cảnh báo đổi dạng | TC-118 | Thêm câu sau câu TFNG | Câu mới mặc định là TFNG | [UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |
| AC2-US-EXM-02 | Kế thừa dạng câu và cảnh báo đổi dạng | TC-119 | Đổi dạng câu đã có dữ liệu | Hỏi xác nhận; Hủy thì giữ nguyên, Đồng ý thì xóa trường không hợp | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |

### US-EXM-03 – Thêm, xóa, sắp xếp câu/nhóm câu và đánh số liên tục

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-03 | Tự đánh lại số thứ tự câu | TC-011 | Thêm, xóa, đổi thứ tự câu và nhóm câu | Số thứ tự câu đánh lại liên tục trong toàn đề | [US-EXM-03-question-numbering.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-03-question-numbering.test.ts) |
| AC1-US-EXM-03 | Tự đánh lại số thứ tự câu | TC-120 | Thêm câu, đổi thứ tự câu và nhóm câu qua nhiều passage | Số câu liên tục toàn đề | [US-EXM-03-question-numbering.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-03-question-numbering.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[US-EXM-03-question-order.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-03-question-order.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |

### US-EXM-04 – Tạo đề Writing Task 2 kèm giới hạn số từ tối thiểu

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-04 | Tạo đề Writing Task 2 | TC-009 | Không nhập số từ tối thiểu | Lưu 250 | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |
| AC1-US-EXM-04 | Tạo đề Writing Task 2 | TC-121 | Đổi số từ tối thiểu thành 300 | Lưu 300 | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts) |
| AC2-US-EXM-04 | Đề bài rỗng | TC-122 | Xuất bản khi đề bài rỗng | Từ chối, giữ Nháp | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |
| AC3-US-EXM-04 | Số từ tối thiểu không hợp lệ | TC-123 | Nhập số từ tối thiểu bằng 0 | Từ chối, lỗi tại ô | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |

### US-EXM-05 – Lưu nháp, kiểm tra khi xuất bản và khóa sửa đáp án đề đã giao

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-010 | Câu 9 thiếu đáp án | Giữ Nháp, đánh dấu và cuộn tới câu 9 | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-124 | Thiếu trường bắt buộc theo dạng câu (thiếu lựa chọn, thiếu chỗ trống) | Liệt kê đủ lỗi | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-125 | Đề không có passage, nhóm câu hoặc câu hỏi | Từ chối | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-126 | Đáp án Điền từ vượt giới hạn số từ | Từ chối | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts) |
| AC2-US-EXM-05 | Lưu nháp đề chưa đủ | TC-127 | Lưu nháp khi còn thiếu đáp án | Lưu được, giữ Nháp | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC3-US-EXM-05 | Khóa sửa sau khi giao | TC-128 | Sửa nội dung hoặc đáp án đề Reading đã giao | Từ chối, chỉ sửa được tiêu đề | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |
| AC3-US-EXM-05 | Khóa sửa sau khi giao | TC-129 | Sửa đề Writing đã giao | Từ chối, chỉ sửa được tiêu đề | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC3-US-EXM-05 | Khóa sửa sau khi giao | TC-237 | Sửa đề Listening hoặc Speaking đã giao | Audio, câu hỏi và thẻ đề bị khóa | Chưa có test |
| AC4-US-EXM-05 | Xuất bản thành công | TC-130 | Xuất bản đề Reading đủ dữ liệu | Chuyển sang Đã xuất bản | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |
| AC4-US-EXM-05 | Xuất bản thành công | TC-131 | Xuất bản đề Writing có đề bài | Chuyển sang Đã xuất bản | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts) |
| AC5-US-EXM-05 | Sửa đề đã xuất bản nhưng chưa giao | TC-132 | Lưu nội dung mới của đề đã xuất bản chưa giao | Hỏi xác nhận, đề quay về Nháp | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |

### US-EXM-06 – Hỗ trợ soạn dạng câu Matching Headings

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-06 | Soạn Matching Headings | TC-062 | Soạn, xuất bản và chấm nhóm Matching Headings | Đúng từng câu | Chưa có test |
| AC2-US-EXM-06 | Thiếu tiêu đề hoặc đáp án | TC-133 | Xuất bản khi một đoạn chưa có đáp án | Từ chối, đánh dấu câu lỗi | Chưa có test |

### US-EXM-07 – Soạn đề Listening có audio

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-07 | Tải audio hợp lệ | TC-040 | Tải MP3 hoặc M4A hợp lệ | Lưu, hiện thời lượng, nghe thử được | Chưa có test |
| AC2-US-EXM-07 | File không hợp lệ | TC-238 | Tải PDF đổi đuôi thành MP3 | Từ chối, lỗi ở ô audio | Chưa có test |
| AC2-US-EXM-07 | File không hợp lệ | TC-239 | Tải file 51 MB | Từ chối, giữ nội dung đã nhập | Chưa có test |
| AC3-US-EXM-07 | Thiếu audio hoặc đáp án | TC-039 | Part 2 thiếu audio, bấm Xuất bản | Giữ Nháp, đánh dấu part 2 | Chưa có test |
| AC3-US-EXM-07 | Thiếu audio hoặc đáp án | TC-240 | Một câu thiếu đáp án, bấm Xuất bản | Giữ Nháp, đánh dấu câu | Chưa có test |
| AC4-US-EXM-07 | Xuất bản đề Listening | TC-241 | Bổ sung audio rồi xuất bản | Đã xuất bản | Chưa có test |
| AC5-US-EXM-07 | Vượt giới hạn cấu trúc | TC-242 | Thêm part thứ 5 hoặc câu thứ 11 trong một part | Không cho thêm | Chưa có test |
| AC6-US-EXM-07 | Audio và hình không mở công khai | TC-276 | Người ngoài lớp xin link audio hoặc hình của đề | Bị từ chối; người có quyền nhận link có thời hạn | Chưa có test |

### US-EXM-08 – Soạn đề Speaking 3 part

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-08 | Soạn đủ 3 part | TC-042 | Nhập đủ 3 part | Tính đúng thời gian tối thiểu, xuất bản được | Chưa có test |
| AC2-US-EXM-08 | Thiếu nội dung | TC-243 | Part 2 thiếu chủ đề | Giữ Nháp, đánh dấu Part 2 | Chưa có test |
| AC2-US-EXM-08 | Thiếu nội dung | TC-244 | Một part chưa có câu hỏi | Giữ Nháp, đánh dấu part đó | Chưa có test |
| AC3-US-EXM-08 | Vượt giới hạn cấu trúc | TC-245 | 13 câu Part 1, 5 gợi ý Part 2 hoặc 9 câu Part 3 | Không cho thêm | Chưa có test |

### US-EXM-09 – Soạn đề Writing có Task 1 và Task 2

Use Case: UC-04, UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-09 | Làm hai task | TC-060 | Student chuyển qua lại hai task rồi nộp | Nội dung và số từ từng task giữ riêng | Chưa có test |
| AC2-US-EXM-09 | Thiếu hình hoặc đề bài Task 1 | TC-134 | Task 1 chưa có hình | Giữ Nháp, đánh dấu Task 1 | Chưa có test |
| AC2-US-EXM-09 | Thiếu hình hoặc đề bài Task 1 | TC-135 | Task 1 chưa có đề bài | Giữ Nháp, đánh dấu Task 1 | Chưa có test |
| AC3-US-EXM-09 | Đề cũ chỉ có Task 2 | TC-136 | Làm và chấm đề Task 2 đã giao trước đây | Như cũ | Chưa có test |
| AC4-US-EXM-09 | Soạn và xuất bản đề hai task | TC-137 | Soạn Task 1 kèm hình PNG và Task 2 | Xuất bản được, Task 1 mặc định 150 từ | Chưa có test |
| AC5-US-EXM-09 | Hình không hợp lệ | TC-138 | Tải hình không phải PNG/JPG | Từ chối, lỗi ở ô hình | Chưa có test |

### US-EXM-10 – Thêm dạng câu cho Reading và Listening

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-10 | Chấm câu chọn nhiều đáp án | TC-063 | Choose TWO: chọn đúng 2 | 2 điểm | Chưa có test |
| AC1-US-EXM-10 | Chấm câu chọn nhiều đáp án | TC-139 | Choose TWO: chọn đúng 1 trong 2 | 1 điểm | Chưa có test |
| AC2-US-EXM-10 | Đề cũ không đổi | TC-140 | Hiển thị và chấm lại đề 3 dạng câu cũ | Kết quả như trước | Chưa có test |
| AC3-US-EXM-10 | Chọn quá số lượng | TC-141 | Choose TWO: chọn 3 | Bị từ chối | Chưa có test |
| AC4-US-EXM-10 | Matching Information và Matching Features | TC-142 | Chấm Matching Information | Đúng từng câu | Chưa có test |
| AC4-US-EXM-10 | Matching Information và Matching Features | TC-143 | Chấm Matching Features | Đúng từng câu | Chưa có test |
| AC5-US-EXM-10 | Gắn nhãn hình | TC-064 | Soạn và làm câu gắn nhãn bản đồ | Nhãn đúng vị trí ở 1280 × 720 | Chưa có test |

### US-ASG-01 – Giao đề đã xuất bản cho lớp với lịch mở và deadline

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-01 | Giao bài hợp lệ | TC-012 | Giao đề đã xuất bản với lịch hợp lệ | Tạo bài, học sinh của lớp thấy bài | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-144 | Giao đề Nháp | Từ chối, nhắc xuất bản trước | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-145 | Deadline không sau giờ mở | Từ chối, lỗi ở ô deadline | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[US-ASG-01-assign-exam.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.tsx)<br>[assignment.form.test.ts](../../frontend/src/features/assignment/__tests__/assignment.form.test.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-146 | Thời lượng bằng 0 hoặc không phải số nguyên | Từ chối, lỗi ở ô thời lượng | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[assignment.form.test.ts](../../frontend/src/features/assignment/__tests__/assignment.form.test.ts) |
| AC3-US-ASG-01 | Chưa có bảng band đúng số câu | TC-147 | Giao đề Reading không có bảng band phù hợp | Từ chối, đề không bị khóa | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |
| AC4-US-ASG-01 | Lớp đã lưu trữ | TC-148 | Giao bài cho lớp đã lưu trữ | Từ chối | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |

### US-ASG-02 – Đóng/mở cổng làm bài tự động theo khoảng

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-02 | Cổng đóng ngoài khung giờ (Scenario UC-05) | TC-149 | Bắt đầu trước giờ mở | Từ chối, không tạo lượt làm | [US-ASG-02-start-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-05-assign-exam/US-ASG-02-start-window.test.ts) |
| AC1-US-ASG-02 | Cổng đóng ngoài khung giờ (Scenario UC-05) | TC-150 | Bắt đầu lúc 22:01 khi deadline 22:00 | Từ chối, không tạo lượt làm | [US-ASG-02-start-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-05-assign-exam/US-ASG-02-start-window.test.ts)<br>[US-ASG-02-open-gate.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-02-open-gate.test.tsx) |
| AC2-US-ASG-02 | Học sinh vào lớp muộn | TC-151 | Vào lớp sau khi bài đã giao, còn hạn | Thấy bài Đang mở và bắt đầu được | [US-ASG-02-open-gate.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-02-open-gate.test.ts) |

### US-ASG-03 – Xem danh sách bài được giao kèm 5 trạng thái

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-03 | Hiển thị đúng 5 trạng thái | TC-013 | Học sinh xem danh sách bài được giao ở các thời điểm khác nhau | Hiển thị đúng 5 trạng thái | [US-ASG-03-assignment-status.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-03-assignment-status.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts) |
| AC1-US-ASG-03 | Hiển thị đúng 5 trạng thái | TC-152 | Xem bài đúng lúc mở và đúng lúc deadline | Vẫn là Đang mở | [US-ASG-03-assignment-status.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-03-assignment-status.test.ts) |

### US-ASG-04 – Theo dõi danh sách nộp bài của từng bài được giao

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-04 | Bảng theo dõi nộp bài | TC-014 | Xem danh sách nộp của lớp | Đủ học sinh, thời điểm nộp, band và ai chưa nộp | [US-ASG-04-submission-list.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-04-submission-list.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts)<br>[US-ASG-04-submission-list.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-04-submission-list.test.tsx) |

### US-ASG-05 – Giao bài cho cả 4 kỹ năng

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-05 | Gợi ý thời lượng | TC-043 | Đề Listening audio 30 phút | Điền sẵn 33 phút, giao được với 33 | Chưa có test |
| AC1-US-ASG-05 | Gợi ý thời lượng | TC-246 | Đề Speaking đủ 3 part | Điền sẵn tổng thời gian chuẩn bị và trả lời | Chưa có test |
| AC2-US-ASG-05 | Trạng thái sau khi nộp | TC-247 | Nộp bài Listening | Đã chấm | Chưa có test |
| AC2-US-ASG-05 | Trạng thái sau khi nộp | TC-248 | Nộp bài Speaking | Đã nộp, thành Đã chấm khi công bố | Chưa có test |
| AC3-US-ASG-05 | Thời lượng dưới mức tối thiểu | TC-249 | Nhập 32 phút cho đề cần 33 | Từ chối, lỗi ở ô thời lượng | Chưa có test |
| AC4-US-ASG-05 | Đề Listening chưa có bảng band | TC-250 | Giao đề Listening không có bảng band phù hợp | Từ chối | Chưa có test |
| AC5-US-ASG-05 | Bắt đầu sát deadline | TC-251 | Còn 10 phút tới deadline | Cảnh báo bị cắt giờ; chỉ tạo lượt khi xác nhận | Chưa có test |
| AC6-US-ASG-05 | Kỹ năng chưa bật | TC-038 | Tắt cờ Listening/Speaking rồi tạo đề | Từ chối rõ ràng; Reading và Writing không đổi | Chưa có test |

### US-TAKE-01 – Bắt đầu Attempt với thời điểm kết thúc do server xác định và ẩn đáp án

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-153 | Bắt đầu 21:30, 60 phút, deadline 22:00 | Kết thúc 22:00 | [US-TAKE-01-end-time.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-end-time.test.ts)<br>[US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-154 | Bắt đầu khi còn xa deadline | Kết thúc sau đúng thời lượng | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-155 | Đọc dữ liệu đề trả về khi bắt đầu | Không có đáp án | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC2-US-TAKE-01 | Chống đổi giờ thiết bị (Scenario SRS) | TC-015 | Lùi giờ máy 30 phút, gửi lúc 10:41 | Thay đổi sau 10:40 bị từ chối | [US-TAKE-01-end-time.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-end-time.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-156 | Mở phòng thi Reading | Hiện đúng passage và dạng câu | [liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-157 | Mở phòng thi Writing | Hiện đề bài và ô soạn thảo | [liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-158 | Đổi giờ máy khi đang thi | Đồng hồ vẫn theo giờ server | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC4-US-TAKE-01 | Lượt làm đã hết giờ hoặc đã đóng | TC-159 | Bắt đầu lại khi lượt đã hết giờ | Từ chối, không tạo lượt mới | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC4-US-TAKE-01 | Lượt làm đã hết giờ hoặc đã đóng | TC-160 | Bắt đầu lại khi bài đã nộp | Từ chối, không tạo lượt mới | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC5-US-TAKE-01 | Phiên đăng nhập không đủ thời gian | TC-161 | Phiên còn ngắn hơn thời lượng + 30 giây | Yêu cầu đăng nhập lại, chưa tạo lượt | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-162 | Mở phòng thi khi bài chưa mở hoặc đã quá hạn | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-163 | Mở phòng thi khi bài đã nộp hoặc đã đóng | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-164 | Mở phòng thi khi lượt làm đã hết giờ | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-165 | Mở phòng thi khi lớp đã lưu trữ | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-166 | Mở phòng thi khi cần đăng nhập lại | Nút đổi thành Đăng nhập lại | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC7-US-TAKE-01 | Không kết nối được máy chủ | TC-167 | Máy chủ lỗi khi mở phòng thi, bấm Thử lại | Vào được, không tạo lượt thứ hai | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |

### US-TAKE-02 – Làm bài Reading trên giao diện chia đôi và thanh điều hướng câu

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-02 | Bố cục IELTS Reading on Computer | TC-016 | Kéo thanh chia và cuộn từng bên | Độ rộng đổi, hai bên cuộn độc lập | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts) |
| AC1-US-TAKE-02 | Bố cục IELTS Reading on Computer | TC-024 | So bố cục phòng thi với ảnh chụp tham chiếu IELTS on Computer | Thanh trên có tên thí sinh và đồng hồ, điều hướng câu ở dưới, font không chân | Chưa có test |
| AC2-US-TAKE-02 | Ba trạng thái câu | TC-168 | Trả lời câu 1, đánh dấu câu 2, bỏ trống câu 3 | Ba trạng thái khác nhau | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[US-TAKE-02-reading-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-02-reading-room.test.tsx) |
| AC2-US-TAKE-02 | Ba trạng thái câu | TC-169 | Bấm số câu trên thanh điều hướng | Nhảy tới đúng câu | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[US-TAKE-02-reading-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-02-reading-room.test.tsx) |

### US-TAKE-03 – Làm bài Writing Task 2 với đề bài chia đôi và bộ đếm từ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-03 | Bộ đếm từ thời gian thực | TC-018 | Gõ bài Writing | Bộ đếm từ cập nhật theo thời gian thực | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-TAKE-03-writing-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-03-writing-room.test.tsx) |

### US-TAKE-04 – Theo dõi đồng hồ đếm ngược và cảnh báo 5 phút cuối

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-04 | Cảnh báo 5 phút cuối | TC-017 | Thời gian còn từ 5 phút trở xuống | Đồng hồ đổi màu cảnh báo | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-04-countdown.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-04-countdown.test.tsx) |
| AC1-US-TAKE-04 | Cảnh báo 5 phút cuối | TC-170 | Đếm tới hết giờ | Dừng ở 00:00 | [US-TAKE-04-countdown.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-04-countdown.test.tsx) |

### US-TAKE-05 – Tự lưu câu trả lời cục bộ, làm bài khi mất mạng và tự đồng bộ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-05 | Tự lưu trực tuyến (NFR-REL-01) | TC-019 | Trả lời 5 câu | Sau 1 giây bản lưu trên thiết bị có đủ 5 câu, sau 10 giây server có đủ 5 câu | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-live-sync.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-live-sync.test.tsx)<br>[US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx)<br>[localDraftStore.test.ts](../../frontend/src/features/exam-room/__tests__/localDraftStore.test.ts)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC2-US-TAKE-05 | Làm bài khi mất mạng (NFR-REL-02) | TC-020 | Giả lập mất mạng, trả lời câu 6 đến 10 | Hiện thanh offline; trong 10 giây sau khi có mạng server có đủ các câu | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx)<br>[US-TAKE-05-offline-banner.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-offline-banner.test.tsx)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-171 | Một câu sửa sau giờ kết thúc trong lô hợp lệ | Chỉ câu đó bị từ chối | [attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-172 | Một câu sai dạng đáp án trong lô hợp lệ | Chỉ câu đó bị từ chối | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-173 | Một câu của lượt làm khác trong lô hợp lệ | Chỉ câu đó bị từ chối | [attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-05 | Chỉ báo đã lưu khi lưu xong | TC-174 | Gửi một lô câu trả lời | Xác nhận sau khi lưu, đúng thứ tự, không có đáp án | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC5-US-TAKE-05 | Gửi lại không ghi trùng | TC-175 | Gửi lại đúng nội dung đã lưu | Không ghi lần hai, trả kết quả cũ | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts) |
| AC6-US-TAKE-05 | Xin giữ dữ liệu trên máy | TC-176 | Trình duyệt đồng ý giữ dữ liệu | Vào thi bình thường | [US-TAKE-05-persistent-storage.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-persistent-storage.test.tsx) |
| AC6-US-TAKE-05 | Xin giữ dữ liệu trên máy | TC-177 | Trình duyệt từ chối | Vẫn làm bài bình thường | [US-TAKE-05-persistent-storage.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-persistent-storage.test.tsx) |
| AC7-US-TAKE-05 | Offline khi còn dưới 5 phút | TC-178 | Mất mạng khi còn dưới 5 phút | Cảnh báo cần kết nối lại trước khi hết giờ | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-live-sync.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-live-sync.test.tsx) |
| AC8-US-TAKE-05 | Không lưu được trên máy | TC-179 | Ghi vào bộ nhớ trình duyệt lỗi | Cảnh báo trên thanh đầu trang, tự hết khi lưu lại được | [US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx) |

### US-TAKE-06 – Đồng bộ trước khi rời trang và khôi phục Attempt còn hạn

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-06 | Khôi phục sau khi tải lại trang (Scenario SRS) | TC-021 | Tải lại trang hoặc mở trên máy khác khi Attempt còn hạn | Cố gắng đồng bộ trước khi tải lại; khôi phục đầy đủ câu trả lời (bản cập nhật sau cùng thắng) và đồng hồ giữ nguyên thời gian còn lại theo giờ server (lệch ≤ 2 giây) | [US-TAKE-06-resume-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-resume-attempt.test.ts)<br>[UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC1-US-TAKE-06 | Khôi phục sau khi tải lại trang (Scenario SRS) | TC-180 | Rời trang khi còn thay đổi chưa gửi | Cố đồng bộ trước khi đóng | [syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC2-US-TAKE-06 | Mở lại trên thiết bị khác | TC-181 | Đăng nhập máy B khi còn hạn | Đúng lượt đang làm, đủ câu đã đồng bộ | [US-TAKE-06-resume-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-resume-attempt.test.ts) |
| AC3-US-TAKE-06 | Bản cập nhật sau cùng thắng | TC-182 | Bản cũ tới server sau bản mới | Giữ bản mới | [US-TAKE-06-last-writer-wins.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-last-writer-wins.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-06 | Hiện bản mới từ thiết bị khác | TC-183 | Máy khác đã lưu bản mới hơn | Màn hình hiện bản mới | [US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx)<br>[localDraftStore.test.ts](../../frontend/src/features/exam-room/__tests__/localDraftStore.test.ts) |
| AC4-US-TAKE-06 | Hiện bản mới từ thiết bị khác | TC-184 | Có bản mới cho câu đang gõ dở | Không ghi đè câu đang gõ | [US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx) |

### US-TAKE-07 – Nộp bài chủ động kèm hộp thoại xác nhận câu chưa làm / số từ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-022 | Bấm Nộp bài khi còn câu chưa trả lời | Hộp thoại hiện số câu chưa trả lời; xác nhận thì bài được nộp | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-07-mock-submit.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-mock-submit.test.tsx) |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-185 | Nộp Writing 190/250 từ | Hộp thoại nêu 190/250 từ | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-186 | Bấm Quay lại làm tiếp | Chưa nộp, tiếp tục làm được | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts) |
| AC2-US-TAKE-07 | Nộp trọn vẹn | TC-187 | Nộp Reading khi còn thay đổi chưa đồng bộ | Lưu đủ, có kết quả ngay | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |
| AC2-US-TAKE-07 | Nộp trọn vẹn | TC-188 | Nộp Writing | Lưu đủ, chờ chấm | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC3-US-TAKE-07 | Nộp lại không tạo kết quả khác | TC-189 | Gửi lại yêu cầu nộp | Trả kết quả đã lưu, không chấm lần hai | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC4-US-TAKE-07 | Vẫn nhận bài chưa đủ | TC-190 | Nộp Writing thiếu từ | Nhận bài, server tự đếm lại số từ | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-07 | Vẫn nhận bài chưa đủ | TC-191 | Nộp Reading còn câu trống | Nhận bài, câu trống tính sai | [US-TAKE-07-blank-answers.test.ts](../../backend/src/modules/grading/__tests__/UC-06-take-exam/US-TAKE-07-blank-answers.test.ts) |
| AC5-US-TAKE-07 | Dọn bản nháp sau khi nộp | TC-192 | Nộp thành công | Xóa bản nháp trên máy, có đường dẫn về trang bài | [US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |
| AC6-US-TAKE-07 | Nộp khi không tới được máy chủ | TC-193 | Xác nhận nộp khi mất kết nối | Hộp thoại còn mở, có nút thử lại, bài còn nguyên | [US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |

### US-TAKE-08 – Tự động nộp khi hết giờ và tự đóng sau 30 giây ân hạn

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-08 | Tự đóng khi đã đóng trình duyệt (Scenario UC-06) | TC-023 | Đồng bộ cuối 10:35, tắt trình duyệt 10:36 | 10:40:30 đóng bằng bản 10:35 và chấm Reading | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts)<br>[US-TAKE-08-reading-auto-close.test.ts](../../backend/src/modules/grading/__tests__/UC-06-take-exam/US-TAKE-08-reading-auto-close.test.ts) |
| AC2-US-TAKE-08 | Nộp trong 30 giây ân hạn | TC-194 | Gói nộp tới lúc 10:40:20 | Nhận, chỉ tính câu sửa trước 10:40:00 | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts)<br>[US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC3-US-TAKE-08 | Từ chối sau ân hạn | TC-195 | Gửi câu trả lời sau 10:40:30 | Từ chối cả lô | [US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC3-US-TAKE-08 | Từ chối sau ân hạn | TC-196 | Gửi câu trả lời khi bài đã nộp | Từ chối cả lô | [US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC4-US-TAKE-08 | Student nộp cùng lúc hệ thống tự đóng | TC-197 | Nộp và tự đóng chạy đồng thời | Chỉ một bên hoàn tất, chấm một lần | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts) |
| AC5-US-TAKE-08 | Nhiều máy chủ cùng quét | TC-198 | Nhiều tiến trình tự đóng gặp một bài | Bài đóng đúng một lần | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-199 | Đồng hồ về 0 khi còn mạng | Khóa sửa và tự nộp | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-200 | Tự nộp lỗi trong ân hạn | Tự thử lại tới khi được | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-201 | Quá ân hạn vẫn chưa nộp được | Hiện màn "Đã hết giờ" | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC7-US-TAKE-08 | Bài đã đóng ở nơi khác | TC-202 | Bài đã nộp từ máy khác | Hiện màn đã đóng, xóa bản nháp trên máy | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |

### US-TAKE-09 – Thử loa và tải trước audio

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-09 | Thử loa | TC-044 | Bấm Thử loa | Phát âm mẫu, chưa tạo lượt làm | Chưa có test |
| AC2-US-TAKE-09 | Mất mạng khi đang nghe | TC-252 | Tải xong audio rồi mất mạng ở part 2 | Audio phát tiếp, câu trả lời lưu trên máy | Chưa có test |
| AC3-US-TAKE-09 | Audio chưa tải xong | TC-253 | Tải audio bị lỗi | Chưa cho phát, có nút tải lại | Chưa có test |

### US-TAKE-10 – Nghe đúng một lần

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-10 | Quay lại part đã nghe | TC-254 | Quay lại part 1 | Sửa được câu trả lời, không phát lại được | Chưa có test |
| AC2-US-TAKE-10 | Tải lại trang khi đang nghe | TC-045 | Tải lại trang ở phút thứ 3 | Nghe tiếp, lệch tối đa 5 giây | Chưa có test |
| AC2-US-TAKE-10 | Tải lại trang khi đang nghe | TC-046 | Gửi vị trí nghe nhỏ hơn hoặc từ hai tab | Server giữ vị trí xa nhất | Chưa có test |
| AC3-US-TAKE-10 | Phát lần lượt các part | TC-255 | Nghe từ part 1 tới part cuối | Tự chuyển part, không có nút dừng và tua | Chưa có test |

### US-TAKE-11 – Kiểm tra micro trước khi nói

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-11 | Từ chối quyền micro | TC-256 | Từ chối quyền | Nút Bắt đầu khóa, có hướng dẫn, chưa tạo lượt | Chưa có test |
| AC2-US-TAKE-11 | Chưa đồng ý lưu bản ghi | TC-257 | Có micro nhưng chưa xác nhận thông báo | Nút Bắt đầu vẫn khóa | Chưa có test |
| AC3-US-TAKE-11 | Chuẩn bị đủ | TC-050 | Cấp quyền, thu thử, nghe lại và xác nhận | Nút Bắt đầu mở | Chưa có test |

### US-TAKE-12 – Thu âm bài nói theo từng phần

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-12 | Thu âm Part 2 | TC-051 | Vào Part 2 | Chuẩn bị 60 giây, thu tối đa 120 giây | Chưa có test |
| AC2-US-TAKE-12 | Kết thúc sớm một câu | TC-258 | Bấm Xong câu này | Lưu, sang câu kế, không thu lại được | Chưa có test |
| AC3-US-TAKE-12 | Hết giờ nói của một câu | TC-259 | Nói quá 45 giây ở Part 1 | Tự dừng, sang câu kế | Chưa có test |
| AC3-US-TAKE-12 | Hết giờ nói của một câu | TC-260 | Nói quá 60 giây ở Part 3 | Tự dừng, sang câu kế | Chưa có test |
| AC4-US-TAKE-12 | Hết giờ làm bài khi đang thu | TC-261 | Đang thu thì tới giờ kết thúc | Dừng thu, phần sau giờ kết thúc không được tính | Chưa có test |

### US-TAKE-13 – Không mất bản ghi khi mất mạng

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-13 | Thu khi mất mạng | TC-052 | Thu 3 câu khi offline rồi có mạng | Server có đủ 3 bản | Chưa có test |
| AC2-US-TAKE-13 | Bản ghi tới muộn trong hạn | TC-053 | File tới phút 14 sau giờ kết thúc | Được tính | Chưa có test |
| AC3-US-TAKE-13 | Tải lại trang khi đang thu | TC-262 | Tải lại sau khi thu 20 giây | Khôi phục ít nhất 15 giây | Chưa có test |
| AC4-US-TAKE-13 | Bản ghi quá hạn | TC-263 | Đăng ký bản ghi ở giây 31 sau giờ kết thúc | Không tính | Chưa có test |
| AC4-US-TAKE-13 | Bản ghi quá hạn | TC-264 | File tới phút 16 | Không tính, bài vẫn đóng đúng | Chưa có test |
| AC5-US-TAKE-13 | Nộp khi thiếu bản ghi | TC-265 | Hết giờ khi còn câu chưa thu | Bài vẫn đóng, câu đó hiện Không có bản ghi | Chưa có test |

### US-GRD-01 – Tự động chấm bài Reading và quy đổi band ngay khi nộp

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-025 | Chấm Multiple Choice và TFNG/YNNG | Đúng khi khớp đáp án | [US-GRD-01-reading-score.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-01-reading-score.test.ts)<br>[reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-203 | Câu Điền từ khác hoa/thường, thừa khoảng trắng | Tính đúng | [reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-204 | Câu trống hoặc vượt giới hạn từ | Tính sai | [reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-205 | Quy đổi số câu đúng theo bảng band 40 câu và 13 câu | Đúng band | [exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC2-US-GRD-01 | Không chấm hai lần | TC-206 | Gửi lại yêu cầu nộp bài đã có kết quả | Kết quả giữ nguyên | [US-GRD-01-reading-score.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-01-reading-score.test.ts) |

### US-GRD-02 – Xem kết quả và đáp án từng câu Reading ngay sau khi nộp bài (`CR-11`)

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-02 | Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11 | TC-026 | Nộp trước deadline rồi mở kết quả | Thấy số câu đúng, band, đúng/sai và đáp án | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[UC-08-view-result.spec.ts](../../e2e/tests/UC-08-view-result.spec.ts)<br>[US-GRD-02-result-page.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-page.test.tsx)<br>[US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |
| AC1-US-GRD-02 | Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11 | TC-207 | Mở kết quả từ danh sách bài đã nộp | Vào đúng bài | [US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |
| AC2-US-GRD-02 | Chặn khi đang làm hoặc không phải chủ bài | TC-208 | Gọi kết quả khi đang làm bài | Từ chối, không lộ đáp án | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[UC-08-view-result.spec.ts](../../e2e/tests/UC-08-view-result.spec.ts)<br>[US-GRD-02-result-page.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-page.test.tsx) |
| AC2-US-GRD-02 | Chặn khi đang làm hoặc không phải chủ bài | TC-209 | Student khác, Teacher hoặc người chưa đăng nhập mở kết quả | Từ chối | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |

### US-GRD-03 – Chấm Writing theo rubric 4 tiêu chí trên màn hình chia đôi

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-03 | Tính và làm tròn band tổng IELTS | TC-028 | Tính band tổng cho 4 bộ điểm có trung bình .25 và .75 | Làm tròn đúng quy tắc trong FR-GRD-04 | [writing-band.unit.test.ts](../../backend/src/modules/grading/__tests__/writing-band.unit.test.ts) |
| AC2-US-GRD-03 | Màn chấm đủ thông tin | TC-027 | Teacher mở màn hình chấm Writing và nhập 4 tiêu chí | Bài làm kèm số từ bên trái; mỗi tiêu chí nhận 0–9 bước 0,5 và nhận xét | [US-GRD-03-grading-work.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-03-grading-work.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC3-US-GRD-03 | Điểm không hợp lệ | TC-210 | Nhập 9.5 hoặc 6.25 | Từ chối | [writing-band.unit.test.ts](../../backend/src/modules/grading/__tests__/writing-band.unit.test.ts)<br>[US-GRD-03-grading-screen.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-03-grading-screen.test.tsx) |

### US-GRD-04 – Lưu nháp và công bố điểm Writing cho học sinh

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-04 | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) | TC-029 | Lưu nháp rồi Student mở bài | Chỉ thấy Đã nộp, không có điểm | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-student-visibility.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx)<br>[US-GRD-04-student-visibility.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.tsx) |
| AC1-US-GRD-04 | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) | TC-211 | Công bố rồi Student mở bài | Thấy 4 điểm, nhận xét và band | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-student-visibility.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx)<br>[US-GRD-04-student-visibility.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.tsx) |
| AC2-US-GRD-04 | Chặn công bố khi thiếu tiêu chí | TC-212 | Công bố khi mới có 3/4 tiêu chí | Từ chối, đánh dấu tiêu chí thiếu | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx) |
| AC3-US-GRD-04 | Không sửa sau khi công bố | TC-213 | Sửa điểm đã công bố | Từ chối, điểm giữ nguyên | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts) |

### US-GRD-05 – Gợi ý chấm Writing bằng AI chạy nền không chặn chấm tay

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-05 | Gợi ý AI thành công và Teacher chỉnh sửa | TC-036 | Bấm Gợi ý AI | Tiếp nhận trong 300 ms, sau đó có band và lỗi kèm trích dẫn | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC1-US-GRD-05 | Gợi ý AI thành công và Teacher chỉnh sửa | TC-214 | Áp dụng gợi ý, sửa điểm rồi công bố | Điểm của Teacher được dùng | [US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-215 | AI trả lời sau 90 giây | Báo thất bại, thử lại được | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-216 | Kết quả sai định dạng | Thử lại tối đa 2 lần rồi báo lỗi | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[ai.validate.unit.test.ts](../../backend/src/modules/grading/ai/__tests__/ai.validate.unit.test.ts) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-217 | Dịch vụ AI lỗi khi đang chấm tay | Điểm đã nhập còn nguyên | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |
| AC3-US-GRD-05 | AI không tự quyết định điểm | TC-218 | AI trả kết quả | Không ghi vào điểm hay trạng thái công bố | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC4-US-GRD-05 | Tắt gợi ý AI | TC-219 | Yêu cầu gợi ý khi đang tắt | Báo đang tắt, chấm tay vẫn chạy | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |

### US-GRD-06 – Nhận kết quả Listening và xem lại

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-06 | Chấm và quy đổi band | TC-048 | Chấm đề 40 câu với 39, 38, 32, 30, 23, 16, 11 câu đúng | Đúng band từng mức | Chưa có test |
| AC2-US-GRD-06 | Chưa tới mốc mở đáp án | TC-047 | Đọc mọi dữ liệu trả về trước deadline + 30 giây | Không có đáp án, transcript, đúng/sai | Chưa có test |
| AC3-US-GRD-06 | Xem lại sau mốc mở | TC-049 | Mở kết quả sau deadline + 30 giây | Có đáp án, transcript và nghe lại được | Chưa có test |

### US-GRD-07 – Nghe và chấm Speaking

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-07 | Màn chấm Speaking | TC-054 | Teacher mở bài đủ 3 part | Nghe lại nhiều lần, nhập được 4 tiêu chí | Chưa có test |
| AC2-US-GRD-07 | Thiếu bản ghi | TC-266 | Câu 4 thiếu bản ghi | Hiện Không có bản ghi, câu khác vẫn nghe và chấm được | Chưa có test |
| AC3-US-GRD-07 | Điểm không hợp lệ | TC-267 | Nhập điểm ngoài 0–9 bước 0,5 | Từ chối | Chưa có test |

### US-GRD-08 – Xem điểm Speaking sau khi công bố

Use Case: UC-07, UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-08 | Chưa công bố | TC-268 | Teacher lưu nháp, Student mở bài | Chỉ thấy Đã nộp | Chưa có test |
| AC2-US-GRD-08 | Đã công bố | TC-055 | Công bố 6.5, 6.5, 6, 6 | Student thấy 4 điểm, nhận xét, band 6.5 và nghe lại được | Chưa có test |
| AC3-US-GRD-08 | Chưa đủ điều kiện công bố | TC-269 | Công bố khi thiếu tiêu chí P | Từ chối | Chưa có test |
| AC3-US-GRD-08 | Chưa đủ điều kiện công bố | TC-270 | Công bố khi còn bản ghi trong 15 phút chờ | Từ chối | Chưa có test |
| AC4-US-GRD-08 | Không sửa sau khi công bố | TC-271 | Sửa điểm Speaking đã công bố | Từ chối | Chưa có test |
| AC5-US-GRD-08 | Xem lại bài thiếu bản ghi | TC-272 | Student mở kết quả có câu thiếu bản ghi | Câu đó hiện Không có bản ghi, câu khác nghe lại được | Chưa có test |
| AC6-US-GRD-08 | Người khác mở bản ghi | TC-041 | Student khác và Teacher khác xin link bản ghi | Bị từ chối; chủ bài và Teacher của lớp nhận được link | Chưa có test |
| AC6-US-GRD-08 | Người khác mở bản ghi | TC-236 | Mở link sau 11 phút | Link hết hạn, không mở được | Chưa có test |

### US-GRD-09 – Hiện đủ ngữ cảnh khi chấm và xem lại

Use Case: UC-07, UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-09 | Đề bài cạnh bài làm | TC-056 | Teacher mở bài Writing | Thấy đề bài và số từ tối thiểu cạnh bài làm | [UC-07-grading-context.spec.ts](../../e2e/tests/UC-07-grading-context.spec.ts)<br>[US-GRD-09-grading-context.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-09-grading-context.test.tsx) |
| AC2-US-GRD-09 | Đáp án theo nhãn | TC-220 | Student xem lại câu trắc nghiệm | Hiện nhãn và nội dung, không hiện mã nội bộ | [UC-08-reading-review.spec.ts](../../e2e/tests/UC-08-reading-review.spec.ts) |

### US-GRD-10 – Chấm Writing hai task

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-10 | Tính band chung | TC-061 | Task 1/Task 2 là 6.0/7.0 và 5.0/6.5 | Band chung 6.5 và 6.0 | Chưa có test |
| AC1-US-GRD-10 | Tính band chung | TC-221 | Đề chỉ có một task | Band chung là band của task đó | Chưa có test |
| AC2-US-GRD-10 | Thiếu điểm một task | TC-222 | Công bố khi Task 1 chưa có điểm | Từ chối, chỉ rõ Task 1 | Chưa có test |

### US-GRD-11 – Xem lại bài kèm đề và giải thích

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-11 | Xem lại từng câu | TC-065 | Chọn câu có giải thích | Hiện đoạn văn, câu hỏi, đáp án và giải thích | Chưa có test |
| AC1-US-GRD-11 | Xem lại từng câu | TC-223 | Chọn câu không có giải thích | Vẫn hiện đủ phần còn lại | Chưa có test |
| AC2-US-GRD-11 | Chưa tới mốc mở đáp án | TC-224 | Mở màn xem lại trước mốc | Không có đáp án và giải thích | Chưa có test |

### US-DSH-01 – Xem bài sắp đến hạn và buổi học sắp tới trên trang chủ

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-01 | Hiển thị trang chủ học sinh | TC-030 | Student vào trang chủ | Thấy bài sắp đến hạn và buổi học sắp tới | [UC-09-student-home.spec.ts](../../e2e/tests/UC-09-student-home.spec.ts) |
| AC2-US-DSH-01 | Chỉ dữ liệu của lớp mình | TC-225 | Student có lớp khác không tham gia | Không thấy bài và buổi học của lớp đó | [US-DSH-01-student-home.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-01-student-home.test.ts) |

### US-DSH-02 – Xem Dashboard tỷ lệ nộp và band trung bình của lớp

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-02 | Tải dashboard lớp nhanh và chính xác | TC-037 | Mở dashboard với 50 học sinh × 20 bài | Dưới 1 giây | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |
| AC1-US-DSH-02 | Tải dashboard lớp nhanh và chính xác | TC-226 | Mở dashboard lớp có điểm nháp và điểm công bố | Chỉ tính điểm đã công bố | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |
| AC2-US-DSH-02 | Không phải chủ lớp | TC-227 | Student hoặc Teacher khác mở dashboard | Từ chối | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |

### US-DSH-03 – Xuất bảng điểm cả lớp ra file CSV

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-03 | Xuất bảng điểm CSV | TC-228 | Xuất CSV của lớp | Đủ học sinh và điểm, bài chưa công bố để trống | [US-DSH-03-export-csv.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-03-export-csv.test.ts) |
| AC2-US-DSH-03 | Không phải chủ lớp | TC-229 | Student hoặc Teacher khác xuất CSV | Từ chối | [US-DSH-03-export-csv.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-03-export-csv.test.ts) |

### US-DSH-04 – Xem biểu đồ tiến bộ band Reading và Writing theo thời gian

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-04 | Hiển thị biểu đồ tiến bộ | TC-230 | Student có 3 bài Reading, 2 bài Writing đã công bố | Đủ hai đường band theo thời gian | Chưa có test |
| AC2-US-DSH-04 | Không có quyền xem | TC-231 | Student khác hoặc Teacher lớp khác mở biểu đồ | Từ chối | Chưa có test |

### US-NTF-01 – Nhận thông báo trong ứng dụng khi có bài mới hoặc có điểm Writing

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-NTF-01 | Thông báo bài mới và điểm Writing | TC-232 | Teacher giao bài mới | Chuông có thông báo kèm liên kết tới bài | Chưa có test |
| AC1-US-NTF-01 | Thông báo bài mới và điểm Writing | TC-233 | Teacher công bố điểm Writing | Chuông có thông báo kèm liên kết | Chưa có test |

### US-NTF-02 – Nhận nhắc hạn trong ứng dụng trước deadline 24 giờ

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-NTF-02 | Nhắc hạn dưới 24 giờ | TC-234 | Còn 18 giờ, chưa nộp | Nhận nhắc hạn | Chưa có test |
| AC1-US-NTF-02 | Nhắc hạn dưới 24 giờ | TC-235 | Còn 18 giờ, đã nộp | Không nhận nhắc hạn | Chưa có test |

### TC không gắn AC

`—` là TC phi chức năng hoặc nghiệm thu chung, không thuộc AC nào.

| TC | Yêu cầu | Loại | Tình huống | File test |
| --- | --- | --- | --- | --- |
| TC-031 | NFR-PERF-01 | Performance | Kiểm thử tải với 50 học sinh × 20 bài được giao | [grading.spec.ts](../../backend/perf/grading.spec.ts) |
| TC-032 | NFR-SEC-03 | Security | Mở Pull Request có chứa một khóa giả | [secret-scan.yml](../../.github/workflows/secret-scan.yml) |
| TC-033 | NFR-MNT-01 | Review | Kiểm tra báo cáo coverage và lịch sử review | Chưa có test |
| TC-034 | NFR-MNT-02 | Review | Đối chiếu tài liệu API với bản đang triển khai | Chưa có test |
| TC-035 | NFR-DEP-01 | Integration | Chạy script dữ liệu demo trên môi trường mới | [demo-seed.test.ts](../../backend/src/shared/seed/__tests__/demo-seed.test.ts) |
| TC-057 | FR-EXM-07, FR-EXM-09, FR-ASG-05 | E2E | Nghiệm thu: Teacher soạn, giao 4 kỹ năng; Student làm và nộp; chấm; Student xem kết quả | Chưa có test |
| TC-058 | NFR-USA-03 | Review | Thu và phát lại bằng micro thật trên Chrome, Edge, Firefox; phát chéo giữa các trình duyệt | Chưa có test |
| TC-059 | NFR-PERF-05 | Performance | Tải audio 30 phút (khoảng 14 MB) ở 10 Mbps | Chưa có test |
| TC-066 | NFR-SEC-07 | Integration | Đồng hồ giả lập: ngày 89 và ngày 91 sau công bố | Chưa có test |
| TC-274 | NFR-PERF-03 | Performance | Tải trang làm bài với mạng 4G giả lập | Chưa có test |
| TC-275 | NFR-USA-02 | Review | Chạy công cụ kiểm tra accessibility trên các màn hình chính | Chưa có test |

## Ánh xạ Business Rule, AC và TC

Bảng cho biết từng BR được kiểm bằng TC nào, lấy từ `businessRules` trong [`traceability.json`](traceability.json). TC được chọn theo nội dung kiểm, không suy từ User Story. Dấu `*` là TC chưa có test tự động.

Trong 76 BR: 40 đã có test, 7 có một phần, 29 chưa có test.

| BR | Quy tắc | Tình trạng | AC: TC | Phần BR chưa có TC |
| --- | --- | --- | --- | --- |
| BR-AUTH-01 | Đăng ký tài khoản | Đã có test | AC1-US-AUTH-01: TC-001, TC-070<br>AC2-US-AUTH-01: TC-071, TC-072, TC-073 |  |
| BR-AUTH-02 | Luồng sau khi đăng ký hợp lệ | Đã có test | AC1-US-AUTH-01: TC-001, TC-070 |  |
| BR-AUTH-03 | Xử lý lỗi đăng ký | Đã có test | AC2-US-AUTH-01: TC-071, TC-072 |  |
| BR-AUTH-04 | Bảo mật mật khẩu | Một phần | AC1-US-AUTH-01: TC-004 | Việc không ghi mật khẩu vào log mới được kiểm tra bằng tay (T-037), chưa có test tự động. |
| BR-AUTH-05 | Phiên đăng nhập & Đăng xuất | Đã có test | AC1-US-AUTH-02: TC-002<br>AC3-US-AUTH-02: TC-003, TC-076<br>AC5-US-TAKE-01: TC-161 |  |
| BR-AUTH-06 | Thông báo lỗi đăng nhập | Đã có test | AC2-US-AUTH-02: TC-075 |  |
| BR-AUTH-07 | Kiểm tra phân quyền & quyền sở hữu ở Server | Đã có test | AC1-US-AUTH-03: TC-079, TC-080<br>AC2-US-AUTH-03: TC-081, TC-082<br>AC2-US-GRD-02: TC-209<br>AC2-US-DSH-02: TC-227<br>AC2-US-DSH-03: TC-229 |  |
| BR-AUTH-08 | Vai trò hệ thống ngoài (Dịch vụ AI) | Đã có test | AC1-US-GRD-05: TC-214<br>AC3-US-GRD-05: TC-218 |  |
| BR-CLS-01 | Thông tin & Sở hữu lớp học | Đã có test | AC1-US-CLS-01: TC-005, TC-090<br>AC5-US-CLS-01: TC-096 |  |
| BR-CLS-02 | Lưu trữ thay cho xóa lớp | Đã có test | AC2-US-CLS-01: TC-091<br>AC3-US-CLS-01: TC-092, TC-093<br>AC4-US-CLS-01: TC-094, TC-095, TC-273<br>AC4-US-ASG-01: TC-148 |  |
| BR-CLS-03 | Mã tham gia lớp 6 ký tự | Đã có test | AC1-US-CLS-01: TC-005<br>AC1-US-CLS-02: TC-097<br>AC2-US-CLS-03: TC-101 |  |
| BR-CLS-04 | Quy trình Student tham gia lớp | Đã có test | AC1-US-CLS-03: TC-006, TC-098 |  |
| BR-CLS-05 | Ngoại lệ khi nhập mã lớp | Đã có test | AC2-US-CLS-03: TC-100, TC-101<br>AC3-US-CLS-03: TC-102 |  |
| BR-CLS-06 | Xóa học sinh khỏi lớp | Đã có test | AC1-US-CLS-03: TC-099<br>AC1-US-CLS-04: TC-103, TC-104, TC-105<br>AC2-US-CLS-04: TC-106 |  |
| BR-CLS-07 | Lịch buổi học & Link phòng họp | Đã có test | AC2-US-CLS-05: TC-007, TC-108<br>AC1-US-CLS-05: TC-107 |  |
| BR-CLS-08 | Xem lịch học | Đã có test | AC1-US-CLS-06: TC-109, TC-110 |  |
| BR-CLS-09 | Nhận xét sau buổi học | Chưa có test | AC1-US-CLS-07: TC-111\*<br>AC2-US-CLS-07: TC-112\*<br>AC3-US-CLS-07: TC-113\* |  |
| BR-EXM-01 | Cấu trúc đề Reading | Đã có test | AC1-US-EXM-01: TC-114<br>AC2-US-EXM-01: TC-115 |  |
| BR-EXM-02 | Đánh số câu liên tục | Đã có test | AC1-US-EXM-03: TC-011, TC-120 |  |
| BR-EXM-03 | Kế thừa dạng câu & Chuyển đổi dạng câu | Đã có test | AC2-US-EXM-02: TC-118, TC-119 |  |
| BR-EXM-04 | Ràng buộc theo Dạng câu hỏi Reading | Một phần | AC1-US-EXM-02: TC-008, TC-116, TC-117<br>AC1-US-EXM-06: TC-062\*<br>AC1-US-EXM-05: TC-124, TC-126<br>AC2-US-EXM-10: TC-140\*<br>AC1-US-GRD-01: TC-203 | Chưa có test cho giới hạn 2–6 lựa chọn của Multiple Choice. |
| BR-EXM-05 | Cấu trúc đề Writing Task 2 | Đã có test | AC1-US-EXM-04: TC-009, TC-121<br>AC3-US-EXM-04: TC-123 |  |
| BR-EXM-06 | Trạng thái Nháp & Điều kiện Xuất bản | Đã có test | AC1-US-EXM-05: TC-010, TC-124, TC-125<br>AC2-US-EXM-04: TC-122<br>AC2-US-EXM-05: TC-127<br>AC4-US-EXM-05: TC-130, TC-131 |  |
| BR-EXM-07 | Khóa đề đã giao | Một phần | AC3-US-EXM-05: TC-128, TC-129, TC-237\* |  |
| BR-EXM-08 | Cấu trúc đề Listening | Chưa có test | AC4-US-EXM-07: TC-241\*<br>AC5-US-EXM-07: TC-242\* |  |
| BR-EXM-09 | File audio | Chưa có test | AC1-US-EXM-07: TC-040\*<br>AC2-US-EXM-07: TC-238\*, TC-239\* |  |
| BR-EXM-10 | Cấu trúc đề Speaking | Chưa có test | AC1-US-EXM-08: TC-042\*<br>AC3-US-EXM-08: TC-245\* |  |
| BR-EXM-11 | Điều kiện xuất bản | Chưa có test | AC3-US-EXM-07: TC-039\*, TC-240\*<br>AC1-US-EXM-08: TC-042\*<br>AC4-US-EXM-07: TC-241\*<br>AC2-US-EXM-08: TC-243\*, TC-244\* |  |
| BR-EXM-12 | Đề Writing hai task | Chưa có test | AC1-US-EXM-09: TC-060\*<br>AC2-US-EXM-09: TC-134\*, TC-135\*<br>AC3-US-EXM-09: TC-136\*<br>AC4-US-EXM-09: TC-137\*<br>AC5-US-EXM-09: TC-138\* |  |
| BR-EXM-13 | Dạng câu mới | Chưa có test | AC1-US-EXM-06: TC-062\*<br>AC1-US-EXM-10: TC-063\*, TC-139\*<br>AC5-US-EXM-10: TC-064\*<br>AC3-US-EXM-10: TC-141\*<br>AC4-US-EXM-10: TC-142\*, TC-143\* |  |
| BR-ASG-01 | Điều kiện giao bài | Một phần | AC1-US-ASG-01: TC-012<br>AC2-US-AUTH-03: TC-082<br>AC2-US-ASG-01: TC-144<br>AC3-US-ASG-01: TC-147<br>AC4-US-ASG-05: TC-250\* |  |
| BR-ASG-02 | Ràng buộc thời gian của Assignment | Đã có test | AC2-US-ASG-01: TC-145, TC-146 |  |
| BR-ASG-03 | Giới hạn lượt làm bài | Đã có test | AC4-US-TAKE-01: TC-159, TC-160<br>AC7-US-TAKE-01: TC-167 |  |
| BR-ASG-04 | Kiểm soát cổng mở/đóng bài | Đã có test | AC1-US-ASG-02: TC-149, TC-150<br>AC1-US-ASG-03: TC-152 |  |
| BR-ASG-05 | Công thức tính thời điểm kết thúc lượt làm (`end\_at`) | Đã có test | AC1-US-TAKE-01: TC-153, TC-154 |  |
| BR-ASG-06 | Trạng thái bài được giao hiển thị cho Student | Một phần | AC1-US-ASG-03: TC-013, TC-152<br>AC2-US-ASG-05: TC-247\*, TC-248\* |  |
| BR-ASG-07 | Học sinh tham gia lớp muộn | Đã có test | AC2-US-ASG-02: TC-151 |  |
| BR-ASG-08 | Theo dõi danh sách nộp bài | Đã có test | AC1-US-ASG-04: TC-014 |  |
| BR-ASG-09 | Thời lượng tối thiểu | Chưa có test | AC1-US-ASG-05: TC-043\*, TC-246\*<br>AC3-US-ASG-05: TC-249\* |  |
| BR-ASG-10 | Trạng thái | Chưa có test | AC2-US-ASG-05: TC-247\*, TC-248\* |  |
| BR-ASG-11 | Bắt đầu sát deadline | Chưa có test | AC5-US-ASG-05: TC-251\* |  |
| BR-TAKE-01 | Giao diện & Công cụ phòng thi | Một phần | AC1-US-TAKE-02: TC-016, TC-024\*<br>AC1-US-TAKE-04: TC-017<br>AC1-US-TAKE-03: TC-018<br>AC3-US-TAKE-01: TC-156, TC-157<br>AC2-US-TAKE-02: TC-168, TC-169 |  |
| BR-TAKE-02 | Tính toàn vẹn thời gian (Server Authority) | Đã có test | AC2-US-TAKE-01: TC-015<br>AC1-US-TAKE-06: TC-021<br>AC3-US-TAKE-01: TC-158 |  |
| BR-TAKE-03 | Tự lưu & Làm bài khi mất mạng | Đã có test | AC1-US-TAKE-05: TC-019<br>AC2-US-TAKE-05: TC-020<br>AC7-US-TAKE-05: TC-178<br>AC2-US-TAKE-08: TC-194<br>AC3-US-TAKE-08: TC-195 |  |
| BR-TAKE-04 | Xử lý khi tải lại trang hoặc mở máy khác trong lúc Attempt còn hạn | Đã có test | AC1-US-TAKE-06: TC-021, TC-180<br>AC2-US-TAKE-06: TC-181<br>AC3-US-TAKE-06: TC-182<br>AC4-US-TAKE-06: TC-183 |  |
| BR-TAKE-05 | Nộp bài chủ động | Đã có test | AC1-US-TAKE-07: TC-022, TC-185, TC-186 |  |
| BR-TAKE-06 | Hết giờ, Thời gian ân hạn 30 giây & Tự đóng Attempt | Đã có test | AC2-US-TAKE-01: TC-015<br>AC1-US-TAKE-08: TC-023<br>AC2-US-TAKE-08: TC-194<br>AC3-US-TAKE-08: TC-195<br>AC6-US-TAKE-08: TC-199, TC-200 |  |
| BR-TAKE-07 | Chống lộ đáp án trong đề thi | Một phần | AC2-US-GRD-06: TC-047\*<br>AC1-US-TAKE-01: TC-155<br>AC4-US-TAKE-05: TC-174<br>AC2-US-GRD-02: TC-208 |  |
| BR-TAKE-08 | Chuẩn bị nghe | Chưa có test | AC1-US-TAKE-09: TC-044\*<br>AC2-US-TAKE-09: TC-252\*<br>AC3-US-TAKE-09: TC-253\* |  |
| BR-TAKE-09 | Nghe một lần | Chưa có test | AC1-US-TAKE-10: TC-254\*<br>AC3-US-TAKE-10: TC-255\* |  |
| BR-TAKE-10 | Tải lại trang khi đang nghe | Chưa có test | AC2-US-TAKE-10: TC-045\*, TC-046\* |  |
| BR-TAKE-11 | Chuẩn bị nói | Chưa có test | AC3-US-TAKE-11: TC-050\*<br>AC1-US-TAKE-11: TC-256\* |  |
| BR-TAKE-12 | Nhịp thu âm | Chưa có test | AC1-US-TAKE-12: TC-051\*<br>AC2-US-TAKE-12: TC-258\*<br>AC3-US-TAKE-12: TC-259\*, TC-260\* |  |
| BR-TAKE-13 | Gửi bản ghi | Chưa có test | AC1-US-TAKE-13: TC-052\*<br>AC3-US-TAKE-13: TC-262\* |  |
| BR-TAKE-14 | Bản ghi đến muộn | Chưa có test | AC2-US-TAKE-13: TC-053\*<br>AC4-US-TAKE-12: TC-261\*<br>AC4-US-TAKE-13: TC-263\*, TC-264\* |  |
| BR-TAKE-15 | Thiếu bản ghi | Chưa có test | AC5-US-TAKE-13: TC-265\*<br>AC2-US-GRD-07: TC-266\*<br>AC5-US-GRD-08: TC-272\* |  |
| BR-GRD-01 | Chấm tự động Reading | Đã có test | AC1-US-GRD-01: TC-025, TC-203, TC-204, TC-205<br>AC2-US-TAKE-07: TC-187 |  |
| BR-GRD-02 | Kiểm soát hiển thị đáp án Reading | Đã có test | AC1-US-GRD-02: TC-026<br>AC1-US-TAKE-01: TC-155<br>AC2-US-GRD-02: TC-208, TC-209<br>AC2-US-GRD-09: TC-220 |  |
| BR-GRD-03 | Chấm Writing theo Rubric 4 tiêu chí | Đã có test | AC2-US-GRD-03: TC-027<br>AC1-US-GRD-04: TC-029<br>AC3-US-GRD-03: TC-210 |  |
| BR-GRD-04 | Quy tắc làm tròn Band tổng Writing | Đã có test | AC1-US-GRD-03: TC-028 |  |
| BR-GRD-05 | Lưu nháp & Công bố điểm Writing | Đã có test | AC1-US-GRD-04: TC-029, TC-211<br>AC2-US-GRD-04: TC-212 |  |
| BR-GRD-06 | Gợi ý chấm Writing bằng AI | Đã có test | AC1-US-GRD-05: TC-036, TC-214<br>AC2-US-GRD-05: TC-215, TC-216, TC-217<br>AC3-US-GRD-05: TC-218<br>AC4-US-GRD-05: TC-219 |  |
| BR-GRD-07 | Chấm Listening | Chưa có test | AC1-US-GRD-06: TC-048\*<br>AC4-US-ASG-05: TC-250\* |  |
| BR-GRD-08 | Xem lại Listening | Chưa có test | AC2-US-GRD-06: TC-047\*<br>AC3-US-GRD-06: TC-049\* |  |
| BR-GRD-09 | Rubric Speaking | Chưa có test | AC1-US-GRD-07: TC-054\*<br>AC3-US-GRD-07: TC-267\* |  |
| BR-GRD-10 | Band Speaking | Chưa có test | AC2-US-GRD-08: TC-055\* |  |
| BR-GRD-11 | Nháp và công bố Speaking | Chưa có test | AC2-US-GRD-08: TC-055\*<br>AC1-US-GRD-08: TC-268\*<br>AC3-US-GRD-08: TC-269\*, TC-270\*<br>AC4-US-GRD-08: TC-271\* |  |
| BR-GRD-12 | Writing hai task | Chưa có test | AC1-US-GRD-10: TC-061\*, TC-221\*<br>AC2-US-GRD-10: TC-222\* |  |
| BR-DSH-01 | Trang chủ Student | Đã có test | AC1-US-DSH-01: TC-030<br>AC2-US-DSH-01: TC-225 |  |
| BR-DSH-02 | Dashboard lớp & Xuất CSV cho Teacher | Đã có test | AC1-US-DSH-02: TC-226<br>AC2-US-DSH-02: TC-227<br>AC1-US-DSH-03: TC-228<br>AC2-US-DSH-03: TC-229 |  |
| BR-DSH-03 | Biểu đồ tiến bộ cá nhân | Chưa có test | AC1-US-DSH-04: TC-230\*<br>AC2-US-DSH-04: TC-231\* |  |
| BR-DSH-04 | Hiệu năng thống kê | Đã có test | AC1-US-DSH-02: TC-037 |  |
| BR-NTF-01 | Thông báo trong ứng dụng | Chưa có test | AC1-US-NTF-01: TC-232\*, TC-233\*<br>AC1-US-NTF-02: TC-234\*, TC-235\* |  |
| BR-MED-01 | File riêng tư | Chưa có test | AC6-US-GRD-08: TC-041\*, TC-236\*<br>AC6-US-EXM-07: TC-276\* |  |
| BR-MED-02 | Ai được nghe bản ghi | Chưa có test | AC6-US-GRD-08: TC-041\* |  |
| BR-MED-03 | Thông báo và lưu trữ | Chưa có test | Không thuộc AC: TC-066\*<br>AC2-US-TAKE-11: TC-257\* |  |

<!-- END AC-TC -->
