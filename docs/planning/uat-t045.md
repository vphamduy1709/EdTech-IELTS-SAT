# T-045 — Checklist nghiệm thu MVP

**Người phụ trách:** Quân · Hỗ trợ: cả nhóm · Ngày kiểm thử: 28/12/2026

**Trạng thái:** Kiểm thử local đạt sau khi sửa và kiểm thử lại, chờ nghiệm thu nhóm trên staging.

## 1. Phạm vi và bản kiểm thử

- T-045 trong [Sprint plan](sprint-plan.md) yêu cầu nghiệm thu đủ 8 use case và sửa lỗi; tiêu chí hoàn thành là 100% bước UAT đạt, không còn lỗi Critical/High, CI xanh, cập nhật sheet 09 và truy vết.
- Nguồn kịch bản: [Đặc tả UC-01–UC-08](../requirements/use-case-specification.md), [Testing & Quality](testing-and-quality.md), đặc tả trong `specs/001-auth` đến `specs/009-student-home-demo-e2e`.
- Nhánh `chore/T-045-uat` dựa trên `origin/main` tại `cb78c19` (#48), tích hợp fast-forward ứng viên T-028 `57a62c4` từ `origin/feat/T-028-autosave-ui`. Tại thời điểm bắt đầu T-028 chưa merge vào `main`; T-028 đã merge qua PR #49 (`0c1cbc6`) ngày 28/12/2026.
- Node.js 22, PostgreSQL 16 local (database kiểm thử riêng), frontend build + backend Express, Playwright ở 1280 × 720 trên Chromium, Firefox, Edge; dữ liệu riêng được tạo qua API. Feature AI mặc định tắt.

## 2. Checklist nghiệm thu 8 use case

Mỗi dòng là một nhóm bước cần nghiệm thu. Chạy thủ công bằng vai trò trong cột bước nghiệm thu trên staging sau khi các thay đổi được merge. Các kịch bản tự động nêu trong bảng đã đạt trên ứng viên tích hợp local; kiểm tra thủ công và chấp thuận của nhóm được theo dõi ở phần 5.

| UC | Bước nghiệm thu và kết quả mong đợi | Bằng chứng tự động | Nghiệm thu staging |
| --- | --- | --- | --- |
| UC-01 Đăng ký / đăng nhập | Đăng ký Teacher và Student; email trùng, mật khẩu < 8 ký tự bị từ chối; đăng nhập giữ phiên sau reload; đăng xuất thu hồi cookie; tài khoản sai vai trò hoặc ngoài quyền bị chặn; hết phiên sau 24h. | TC-001–004, `auth.spec.ts`, `auth.test.ts`, `classroom.test.ts`, kiểm thử phiên phòng thi | Pending |
| UC-02 Quản lý lớp và buổi học | Teacher tạo, sửa, lưu trữ lớp; tạo lại mã 6 ký tự; danh sách học sinh và xóa thành viên cập nhật đúng; tạo buổi học và chặn giờ kết thúc sai; lớp đã lưu trữ/mã cũ bị khóa theo quy tắc. | TC-005–007, `classroom.test.ts`, `classroom.spec.ts` | Pending |
| UC-03 Tham gia lớp | Student nhập mã, xem trước lớp/giáo viên, xác nhận, tham gia lớp thứ hai; mã cũ/sai bị từ chối; không ghi danh trùng; xem lịch các lớp đã tham gia và mở đúng link buổi học. | TC-006/007, `classroom.spec.ts` | Pending |
| UC-04 Soạn đề Reading/Writing | Teacher tạo passage và nhóm câu, đổi loại/dàn thứ tự câu; lưu và reload; đề thiếu đáp án bị chặn xuất bản, câu thiếu được đánh dấu; Writing mặc định 250 từ, prompt rỗng bị chặn; đề đã giao bị khóa nội dung. | TC-008–011, `exam-authoring.spec.ts`, backend module exam | Pending |
| UC-05 Giao bài | Teacher chọn đề đã xuất bản, lớp, giờ mở, deadline, thời lượng; deadline sai bị chặn; retry sau mất phản hồi tạo đúng một bài; Student có đủ 5 trạng thái thực, ngoài cửa sổ không bắt đầu được; danh sách Teacher thấy bài nộp và điểm nháp. | TC-012–014, `assignment.spec.ts`, `assignment.test.ts`, `attempt.start.test.ts` | Pending |
| UC-06 Làm bài | Student bắt đầu/resume cùng Attempt; giao diện chia đôi, điều hướng và cờ xem lại; đồng hồ theo server, đổi màu khi còn 5 phút; 5 câu lưu máy ≤ 1s và server ≤ 10s; mất mạng làm 5 câu nữa, nối lại đồng bộ; reload và phiên khác khôi phục bài, giờ lệch ≤ 2s; thay đổi mới nhất thắng; hủy/xác nhận nộp hiển thị câu chưa trả lời; Writing đếm từ và cho nộp khi thiếu từ; hết giờ tự đóng và 30s ân hạn. | TC-015–023, `live-exam-uat.spec.ts`, `exam-room.spec.ts`, `assignment.spec.ts`, `attempt-sync.spec.ts`, backend attempt và frontend exam-room | Pending |
| UC-07 Chấm Writing | Teacher mở bài nộp, thấy bài & số từ; chấm TR/CC/LR/GRA 0–9 bước 0,5; lưu nháp, reload, tính band theo quy tắc, công bố; học sinh chỉ xem điểm sau công bố và Teacher ngoài quyền bị chặn. | TC-027–029, `assignment.spec.ts`, backend module grading | Pending |
| UC-08 Xem kết quả | Reading hiện band/số câu đúng ngay sau nộp; API đề và kết quả trước deadline + 30s không lộ đáp án; sau mốc đó xem đúng/sai từng câu và lọc câu sai; Writing chờ chấm rồi hiển thị đủ rubric, nhận xét và band đã công bố. | TC-025/026/029, `live-exam-uat.spec.ts`, `student-result.spec.ts`, `assignment.spec.ts`, backend module grading | Pending |

## 3. Sổ lỗi và thay đổi kiểm thử

| ID | Use case | Hiện tượng | Mức độ | Thay đổi | Retest |
| --- | --- | --- | --- | --- | --- |
| UAT-01 | UC-06, UC-08 | Màn hình phòng thi T-028 sau khi nộp Reading chỉ thông báo đã nộp; thiếu band, số câu đúng và đường dẫn trực tiếp đến kết quả. | Medium | Hiển thị điểm tổng hợp trả về từ API-30, thêm nút Xem kết quả cho Reading/Writing. Khi bài đã đóng mà máy không nhận được phản hồi nộp (rớt mạng, nộp ở thiết bị khác), lấy điểm qua API-31. | Pass local, 3/3 trình duyệt; phần API-31 retest 29/12/2026 trên Chromium, Firefox |
| UAT-02 | UC-05 | Kịch bản hồi quy cũ tự gắn trạng thái đã nộp/đã chấm vào phản hồi assignment nên có thể bỏ sót lỗi tích hợp. | Khoảng trống kiểm thử | Thay bằng Attempt thực, nộp bài, lưu nháp và công bố qua API; kiểm tra trạng thái đọc từ server. | Pass local, 3/3 trình duyệt |
| UAT-03 | UC-06 | Kịch bản phiên thứ hai điều hướng trước khi đăng nhập xong, dẫn đến redirect về login và timeout. | Lỗi kịch bản test | Đợi URL Student sau login, chờ nút tiếp tục và giới hạn thời gian chờ phản hồi. | Pass local, 3/3 trình duyệt |

## 4. Kết quả chạy và truy vết

- Frontend build, lint và Vitest đạt 184/184 test (23 file), coverage dòng 91,54%.
- Backend build, lint, Prisma deploy (8 migration), seed và Vitest đạt 266/266 test (27 file), coverage dòng 98,06%.
- Playwright: lần đầu 54/57, 3 lỗi do UAT-03. Sau khi sửa, chạy lại toàn bộ ba file `assignment.spec.ts`, `live-exam-uat.spec.ts`, `student-result.spec.ts` đạt **18/18** (2,9 phút). Kết hợp 39 ca của các file còn lại ở lượt đầu, cả 57 ca trên Chromium, Firefox, Edge đều có kết quả Pass local.
- TypeScript cho các file E2E thay đổi đạt; script `node scripts/check-traceability.mjs` đạt, 37 TC và 60 file test được kiểm tra. TC-024 (review layout), TC-031 (performance), TC-033 (review) và TC-034 (review API) vẫn cần các bước nghiệm thu tương ứng.
- Không phát hiện lỗi Critical/High còn mở trong các kịch bản local đã chạy. Kết luận chất lượng bản release chờ nghiệm thu staging.
- Truy vết tự động tại [traceability.json](traceability.json), hướng dẫn chạy lại tại [E2E README](../../e2e/README.md).

### Nội dung đề xuất cập nhật sheet 09 sau review

| Test case | Bằng chứng cần ghi vào Actual Result |
| --- | --- |
| TC-013, TC-014 | 5 trạng thái lấy từ Attempt và điểm thật; giáo viên retry giao bài cùng idempotency key, thấy bài đã nộp và điểm nháp. |
| TC-017 | Đồng hồ so với API-31 lệch ≤ 2s; thay đổi giờ client −30 phút, cảnh báo 5 phút. |
| TC-018 | Writing phòng thi thật đếm 5/250 từ, xác nhận cảnh báo thiếu từ và nộp thành công. |
| TC-019 | 5 đáp án vào IndexedDB ≤ 1s, API-31 có đủ trong ≤ 10s. |
| TC-020 | Thêm 5 câu lúc offline vẫn lưu trên máy; sau khi nối lại API-31 có đủ 10 câu. |
| TC-021 | Reload và mở phiên khác giữ cùng Attempt, thời điểm bắt đầu/kết thúc và đáp án; thay đổi mới nhất được khôi phục, đồng hồ lệch ≤ 2s. |
| TC-022 | Hộp thoại báo 3 câu chưa trả lời; hủy giữ IN_PROGRESS, xác nhận chuyển SUBMITTED; hiện điểm và mở kết quả. |
| TC-026 | Đề không chứa đáp án, kết quả chỉ hiện điểm trước deadline + 30s; API review 409 rồi 200, bảng 13 câu xuất hiện và lọc được 12 câu sai (1 câu đúng). |
| TC-027, TC-029 | Nhập 4 tiêu chí, reload giữ nháp; học sinh không thấy nháp, sau công bố thấy band 6,5 và đủ nhận xét. |

Đính kèm SHA bản đã merge và URL CI khi ghi kết quả, giữ Acceptance Status Pending đến lúc nhóm nghiệm thu. Sheet 09 đã được đối chiếu; bản ghi này chuẩn bị nội dung cập nhật theo bước 5 của development-process.

## 5. Điều kiện đóng T-045

- [x] Hoàn thành các ca tự động local, lưu kết quả thực tế và lỗi.
- [ ] T-028 đã merge vào `main` (PR #49); còn phối hợp với Vũ xác nhận T-044 và bản MVP cần nghiệm thu.
- [ ] Review PR T-045, CI xanh, sửa lỗi được merge.
- [ ] Xác nhận môi trường staging và dữ liệu demo an toàn theo T-038/TC-035, thực hiện lại 8 UC. Mở link Meet/Zoom thực tế, so wireframe T-013, kiểm tra phiên hết hạn, mất mạng/hết giờ trên ba trình duyệt. TC-024 cần review thiết kế.
- [ ] Cập nhật kết quả và lỗi vào [sheet 09 Testing & Quality](https://docs.google.com/spreadsheets/d/12tfJTA9rHRxsa90sGkOkNe0ls29i1syI1T-9xZG_jMY/edit#gid=109); cập nhật trạng thái nghiệm thu sau khi PO/nhóm xác nhận.
- [ ] 100% bước nghiệm thu đạt, 0 lỗi Critical/High còn mở trên bản release; chuyển giao kết quả cho T-046.

Giới hạn: TC-007 kiểm tra link dẫn ra ngoài bằng HTML tĩnh; cần kiểm tra dịch vụ Meet/Zoom thật khi nhóm cung cấp link. T-045 tập trung 8 UC của MVP; dashboard lớp T-042 và các mục mở rộng SHOULD cần nghiệm thu theo đặc tả riêng nếu được đưa vào bản phát hành.
