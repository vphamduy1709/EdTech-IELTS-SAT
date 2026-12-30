# Quickstart: kiểm tra trang giới thiệu và đăng nhập

Dùng khi review PR code của T-082. Chuẩn bị database và biến môi trường theo `README.md` ở gốc repo.

```bash
docker compose up -d
npm --prefix backend run dev
npm --prefix frontend run dev      # mở http://localhost:5173
```

| # | Làm | Phải thấy | AC |
| --- | --- | --- | --- |
| 1 | Mở `/` khi chưa đăng nhập, bấm Đăng nhập, rồi bấm Esc | Form mở trên trang, con trỏ ở ô email; Esc thì về `/` | 01, 02 |
| 2 | Bấm "Tạo tài khoản giáo viên" | Form đăng ký mở, đã chọn Giáo viên | 03 |
| 3 | Mở thẳng `/login` và `/register` | Form tương ứng mở sẵn | 04 |
| 4 | Đăng nhập, rồi mở lại `/` | Vào trang chủ theo vai trò | 05 |
| 5 | Mở `/login?reauth=1&next=<đường dẫn bài thi>`, đổi qua lại hai form, đóng rồi mở lại, đăng nhập | Vào đúng bài thi | 06, 07 |
| 6 | Đọc hết trang | "Sắp có" ở ảnh đầu trang và tab Theo dõi từng học sinh; không có chữ "AI"; tên là IELTS Prep, trong app cũng vậy | 08, 09, 10 |
| 7 | Thu cửa sổ còn 375 px, cuộn hết trang, mở form | Không cuộn ngang | 11 |

Chạy kiểm tra tự động:

```bash
npm --prefix frontend run lint && npm --prefix frontend run build && npm --prefix frontend run test:coverage
npm --prefix e2e test
node scripts/check-traceability.mjs
```
