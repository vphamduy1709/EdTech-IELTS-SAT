### **1. Tác dụng và cách điền từng tab**

| **Tab** | **Tác dụng** | **Bạn nhập gì** | **Tự tính gì** |
| :---: | :---: | :---: | :---: |
| **00 README** | Thiết lập chung và hướng dẫn | Tên dự án, ngày bắt đầu, deadline, năng lực mỗi người (B12, đang tạm tính 15 SP), ngưỡng utilization 100%/70%, hệ số kịch bản, ngưỡng SPI, danh sách dropdown | Sprint hiện tại (B11), ngày hôm nay (B10) |
| **01 Dashboard** | Tổng quan: SP, SPI, dự báo kịp hạn, cảnh báo | Không nhập | Tổng SP, SP Done, SPI, dự báo ngày hoàn thành, số lượng cảnh báo |
| **02 Sprint Planning** | Nguồn dữ liệu gốc, mỗi dòng là một task | Task ID, sprint, Feature ID (cột E, đang ẩn), tên và mô tả, FR/NFR, priority, vai trò, người làm, người hỗ trợ, SP, complexity, **Status**, Planned Start/End, dependencies, acceptance criteria, DoD | Ngày sprint (lấy từ 08), mục tiêu sprint, dòng tiêu đề sprint kèm tổng SP |
| **03 Team & Workload** | Khối lượng và năng lực từng người | Danh sách thành viên (A6:A15) và thông tin cơ bản | Capacity, utilization, SP được giao và đã Done, danh sách Blocked Tasks, ma trận RACI |
| **04 Feature by Role** | Gom task theo feature và vai trò | Danh sách feature (A6:A20) và thông tin feature | SP theo feature, SP theo vai trò, trạng thái từng feature |
| **05 Progress Tracking** | Tiến độ từng task, burndown, burnup | Không nhập | Completed SP, Remaining SP, Delay, Schedule Flag, dữ liệu biểu đồ |
| **06 Backlog & Traceability** | Kiểm tra mỗi FR/NFR có task chưa | Danh sách yêu cầu (cột A–G, I–K) | Số task phục vụ, tổng SP, trạng thái, hạn muộn nhất, cảnh báo quá hạn |
| **07 Dependencies & Risks** | Phụ thuộc giữa task và rủi ro | Cặp predecessor/successor, bảng rủi ro | Owner, ngày, trạng thái hai đầu, cảnh báo phụ thuộc, mức rủi ro |
| **08 Sprint Review** | Thông tin từng sprint | Sprint ID, tên, ngày bắt đầu/kết thúc, mục tiêu, deliverable, DoD sprint, phụ thuộc, rủi ro, bảng retro | Số ngày làm việc, capacity, planned SP, MUST SP, completed SP, danh sách task chưa Done |
| **09 Testing & Quality** | Test case và kết quả kiểm thử | Thêm test case vào cuối bảng | Độ phủ test (theo README). Mình chưa kiểm tra chi tiết tab này |
| **10 Change & Decision Log** | Nhật ký thay đổi và quyết định | Ghi từng thay đổi phạm vi hoặc quyết định | Chênh lệch SP so với baseline |
| **SRPINT AGILE PLANNING, TEAM ROLE, SRPINT GOAL** | Baseline ngày 21/11, để đối chiếu | Không sửa | Dashboard và 10 đối chiếu với baseline |

### **2. Thứ tự nên điền**

- **00 README:** năng lực, deadline, danh sách dropdown.
- **08 Sprint Review:** sprint và ngày, vì 02 lấy ngày sprint từ đây.
- **03 và 04:** danh sách thành viên và feature, để dropdown ở 02 có dữ liệu.
- **06:** danh sách yêu cầu FR/NFR.
- **02:** task. Đây là bước quan trọng nhất.
- **07, 09, 10:** phụ thuộc, test, nhật ký.

### **3. Đổi gì thì ảnh hưởng gì**

- **Status ở 02:** 05 (Completed SP, Remaining SP, Schedule Flag, burndown), 01 (SP Done, SPI, dự báo), 03 (SP Done theo người, danh sách Blocked), 04 (trạng thái feature), 06 (trạng thái yêu cầu), 07 (cảnh báo INVALID COMPLETION), 08 (completed SP, danh sách task chưa Done). Chỉ chọn Done khi task đạt DoD.
- **Planned Start/End ở 02:** 05 (Duration, Delay, Schedule Flag, PV), 01 (PV và SPI), 06 (quá hạn, hạn muộn nhất), 07 (SCHEDULE CONFLICT, DEPENDENCY WARNING).
- **Story Points ở 02:** 03 (utilization), 04 (SP theo feature và vai trò), 05, 08 (planned SP), 01 (tổng SP và dự báo), 10 (chênh lệch baseline).
- **Member hoặc Role ở 02:** 03 (khối lượng từng người, RACI), 04 (SP theo vai trò), 05.
- **FR/NFR ở 02:** 06 (số task và độ phủ yêu cầu).
- **Feature ID ở 02 (cột E, đang ẩn):** 04 (gom task theo feature), 03 (RACI).
- **Dependencies ở 02:** 07 (bảng phụ thuộc tự tạo), 05 (DEPENDENCY WARNING), 01 (đếm cảnh báo).
- **Blocked ở 02:** 03 (danh sách Blocked Tasks), 01 (số task bị chặn), 05.
- **Ngày sprint ở 08:** 02 (Sprint Start/End), 05 và 01 (theo ngày).
- **Năng lực ở README (B12):** 03 (capacity), 08 (capacity), 01 (dự báo).
- **Deadline ở README (B9):** 05 (cờ trễ), 06 (LATE), 01 (dự báo).
- **Ngày hôm nay ở README (B10):** mọi công thức theo ngày: OVERDUE, PV, burndown, SPI, sprint hiện tại.
- **Bảng rủi ro ở 07:** 01 (rủi ro hàng đầu và số Critical/High).
- **Test case ở 09:** độ phủ ở 06 và 01 (theo README).
- **Tab 10:** chỉ ghi nhận. Riêng ô I12 đối chiếu SP ở 02 với baseline.

### **4. Lưu ý khi điền**

- Không gõ đè lên cột xám hoặc các ô bên dưới công thức kiểu mảng. Nếu thấy \#REF!, xóa giá trị bị gõ đè ở ô phía dưới.
- Feature ID ở 02 đang ẩn. Khi thêm task mới, cần bỏ ẩn cột này để điền.
- Khi thêm task, chèn đúng trong khối sprint tương ứng ở 02, không chèn vào dòng tiêu đề sprint.
- Không gõ số vào Dashboard. Dashboard chỉ đọc số liệu.
