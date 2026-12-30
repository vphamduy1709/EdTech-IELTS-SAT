# Thiết kế giao diện (T-013)

## Quyết định thiết kế đã chốt

Dựa trên **Design 1**, nhóm đã chốt phương án chính thức cho toàn bộ ứng dụng và phòng thi:

| Phạm vi | Lựa chọn đã chốt | Chi tiết token / bố cục |
| --- | --- | --- |
| **Ứng dụng (17 màn)** | **Phương án B** · **Inset** · **Vivid** · **Xanh biển** | Sidebar thống nhất cho cả Giáo viên & Học sinh; khung nội dung `Inset` bo góc trên nền `#f4f4f6`; sắc `Vivid` (gradient CTA & màu phân loại kỹ năng); màu nhấn Xanh biển `#2563eb` (`--primary-ink: #1d4ed8`, gradient `--accent-to: #7c3aed`) |
| **Phòng thi (Reading & Writing)** | **Phương án B** · **Luyện tập (Ấm)** · **Xanh biển** | Trạng thái nổi rõ (đồng hồ giữa thanh trên, cờ Xem lại cạnh từng câu, tab chọn Part); kiểu `Luyện tập (Ấm)` (`soft`: nền `#f7f6f3`, font `Be Vietnam Pro`); màu nhấn Xanh biển `#2563eb` |

## Thư mục wireframe

| Thư mục | Nội dung | Mở |
| --- | --- | --- |
| `design-1/app/` | 17 màn Giáo viên, Học sinh, Đăng nhập, Đăng ký (mặc định mở đúng cấu hình đã chốt: Phương án B · Inset · Vivid · Xanh biển) | [`design-1/app/wireframe.html`](design-1/app/wireframe.html) |
| `design-2/landing/` | Trang giới thiệu, Đăng nhập, Đăng ký (CR-12) | [`design-2/landing/index.html`](design-2/landing/index.html) |
| `design-1/exam-room/` | Phòng thi Reading và Writing Task 2 (mặc định mở đúng cấu hình đã chốt: Phương án B · Luyện tập (Ấm) · Xanh biển) | [`design-1/exam-room/wireframe.html`](design-1/exam-room/wireframe.html) |

Các file mở thẳng bằng trình duyệt, không cần mạng (nhờ thư mục `vendor/`). Nút "Bắt đầu làm bài" ở màn Trước khi thi dẫn thẳng sang phòng thi theo đúng cấu hình đã chốt.

**Trạng thái duyệt:** Đã chốt (dựa trên Design 1: Phương án B, Inset Vivid, Xanh biển; Phòng thi Phương án B, Luyện tập (Ấm), Xanh biển).

## Điều chỉnh để khớp API contract (CR-09, 04/12/2026)

Các màn Teacher soạn đề trong `design-1/app/wireframe.html` có một số phần tử cần dữ liệu hoặc API không có trong [API contract v1.1.1](<../architecture/Overall Design/API contract/03-api-contract-v1.1.md>). Bản cài đặt T-019 làm theo bảng dưới; wireframe giữ nguyên để đối chiếu bố cục.

| # | Màn | Wireframe | Bản cài đặt (khớp contract) |
| --- | --- | --- | --- |
| A | `gv-de` | Cột Nội dung (số passage/câu), Đã giao (số lớp), Cập nhật, cảnh báo "thiếu đáp án"; lọc kỹ năng, tìm kiếm | Chỉ hiện Tên, Kỹ năng, Trạng thái, Đã khóa từ `ExamSummary` (API-19). Lọc Nháp / Đã xuất bản gửi lên server (`status`); lọc kỹ năng và tìm theo tên làm ở client trên trang đang tải |
| B | `gv-soan-reading` (đã giao) | Nút "Nhân bản thành đề mới" | Không có (contract không có API nhân bản đề) |
| C | Header trình soạn đề | "Đã giao cho 2 lớp" | "Đã giao, nội dung bị khóa" theo `contentLocked`, không nêu số lớp |
| D | Header trình soạn đề | "Đã lưu nháp lúc 10:21" | Giờ lưu thành công gần nhất trong phiên làm việc (client), vì contract không có `updatedAt` |
| E | Câu hỏi, nhóm câu | Kéo-thả bằng tay nắm | Nút "Lên"/"Xuống" (dùng được bằng bàn phím); thứ tự mảng quyết định `position`/`number` (API-21) |
| F | Header trình soạn đề | Nút "Xem thử"; khung "Học sinh sẽ thấy" ở màn Writing | Giữ khung xem trước Writing (chỉ client); chưa làm "Xem thử" cho Reading |

Quyết định ghi tại [`change-decision-log.md`](../planning/change-decision-log.md) (CR-09 / D-08).

## Trang giới thiệu, Đăng nhập, Đăng ký (CR-12, 31/12/2026)

Ba màn này theo [`design-2/landing/index.html`](design-2/landing/index.html), thay cho hai màn Đăng nhập, Đăng ký trong `design-1/app/wireframe.html` (giữ nguyên để đối chiếu). Các màn khác giữ theo Design 1 đã chốt ở T-013. Phần theo dõi học sinh trong [`design-2/app/`](design-2/app/wireframe.html) là đề xuất, **chưa được duyệt để làm**.

Bản cài đặt T-082 khác bản mẫu ở ba điểm:

| # | Chỗ | Bản mẫu | Bản cài đặt |
| --- | --- | --- | --- |
| A | Ảnh đầu trang (Tổng quan của giáo viên, lời nhắc trên điện thoại học sinh) | Không có nhãn | Có nhãn "Sắp có", vì hai màn này chưa có trong app |
| B | Tab Chấm Writing; mục hỏi đáp "AI có tự chấm Writing không?" | Có nhắc gợi ý AI | Bỏ cả hai cho tới khi bật tính năng gợi ý AI |
| C | Tên sản phẩm trong app | Trang mẫu ghi IELTS Prep, menu app đang ghi "IELTS & SAT" | Dùng IELTS Prep ở mọi chỗ |

Quyết định ghi tại [`change-decision-log.md`](../planning/change-decision-log.md) (CR-12 / D-19). Đặc tả: [`specs/015-landing-login`](../../specs/015-landing-login/spec.md).
