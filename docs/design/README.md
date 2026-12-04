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
| `design-1/exam-room/` | Phòng thi Reading và Writing Task 2 (mặc định mở đúng cấu hình đã chốt: Phương án B · Luyện tập (Ấm) · Xanh biển) | [`design-1/exam-room/wireframe.html`](design-1/exam-room/wireframe.html) |

Hai file mở thẳng bằng trình duyệt, không cần mạng (nhờ thư mục `vendor/`). Nút "Bắt đầu làm bài" ở màn Trước khi thi dẫn thẳng sang phòng thi theo đúng cấu hình đã chốt.

**Trạng thái duyệt:** Đã chốt (dựa trên Design 1: Phương án B, Inset Vivid, Xanh biển; Phòng thi Phương án B, Luyện tập (Ấm), Xanh biển).
