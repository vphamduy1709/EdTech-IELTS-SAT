# Design 1 (Đã chốt) — Phương án B · Inset Vivid · Xanh biển

Bản thiết kế chính thức toàn bộ ứng dụng (17 màn Giáo viên / Học sinh / Xác thực + Phòng thi Reading & Writing) dựng theo quy chuẩn `ui-ux` (`P13` 10 Bộ mặt, `P17` 3 nấc Sắc, `brand-tokens.md`, `locked-rules.md`, đã kiểm định `probe.mjs`).

## Cấu hình đã chốt

| Trục thiết kế | Ứng dụng (`app/`) | Phòng thi (`exam-room/`) |
| --- | --- | --- |
| **Phương án bố cục** | **Phương án B** — Đồng nhất Sidebar trái cho cả Học sinh & Giáo viên; Đăng nhập thẻ nổi giữa màn | **Phương án B** — Trạng thái nổi rõ (đồng hồ giữa thanh trên, cờ Xem lại cạnh từng câu, tab chọn Part) |
| **Bộ mặt / Kiểu** | **Inset** (`data-kieu="inset"`, khung nội dung bo góc trên nền `#f4f4f6`, font `Inter`) | **Luyện tập (Ấm)** (`data-kieu="soft"`, nền ấm `#f7f6f3`, viền `#e7e5e0`, font `Be Vietnam Pro`) |
| **Sắc (`P17`)** | **Vivid** (`data-sac="vivid"` — CTA gradient, viền Hero, vệt màu loang nhẹ, màu phân loại kỹ năng cố định) | Trung tính ấm tập trung làm bài |
| **Màu nhấn** | **Xanh biển** (`xanh-duong`: `--primary: #2563eb`, `--primary-ink: #1d4ed8`, `--accent-to: #7c3aed`) | **Xanh biển** (`xanh-duong`: `--primary: #2563eb`) |
| **Responsive & Control** | Hỗ trợ Desktop & Mobile (`375px`) có menu drawer; 100% custom select/picker | Desktop-only (`>= 1280 × 720`), split-screen kéo được thanh chia |

## Cách mở xem

| Thư mục | Nội dung | File mở trực tiếp |
| --- | --- | --- |
| `app/` | 17 màn Học sinh, Giáo viên, Đăng nhập, Đăng ký (mặc định: **Phương án B · Inset · Vivid · Xanh biển**) | [`app/wireframe.html`](app/wireframe.html) |
| `exam-room/` | Phòng thi Reading & Writing Task 2 (mặc định: **Phương án B · Luyện tập (Ấm) · Xanh biển**) | [`exam-room/wireframe.html`](exam-room/wireframe.html) |

> Có thể mở trực tiếp bằng trình duyệt (không cần mạng nhờ thư mục `vendor/`; khi có mạng sẽ tự nạp thêm font **Be Vietnam Pro** và **IBM Plex Sans**). Dùng phím `←` / `→` để đi lần lượt qua 17 màn; thanh công cụ phía trên vẫn giữ nguyên các tuỳ chọn để đối chiếu khi cần.

## Ảnh chụp kiểm thử (`probe.mjs`)

Ảnh chụp thật ở 1280px và 375px sau khi kiểm tra đạt **0 lỗi Hỏng (`P`)** nằm trong:
- [`app/screenshots/probe-home/`](app/screenshots/probe-home/) — Trang chủ Học sinh (`1280.png`, `375.png`)
- [`app/screenshots/probe-gv-lop/`](app/screenshots/probe-gv-lop/) — Lớp học Giáo viên
- [`app/screenshots/probe-login/`](app/screenshots/probe-login/) — Đăng nhập
- [`app/screenshots/probe-result/`](app/screenshots/probe-result/) — Kết quả Reading
- [`exam-room/screenshots/probe-reading/`](exam-room/screenshots/probe-reading/) — Phòng thi Reading
