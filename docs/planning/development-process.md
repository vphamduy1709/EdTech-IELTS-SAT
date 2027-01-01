# Quy trình Phát triển & Kiểm thử (Development Process)

Tài liệu này mô tả quy trình làm việc chuẩn hiện tại của nhóm (**Vũ, Quang, Khánh, Quân**) từ khi nhận task trong **Sprint Planning** đến khi hoàn thành, pass CI/CD, cập nhật truy vết và nghiệm thu.

---

## 1. Nguồn sự thật & Cấu trúc công việc

| Thành phần | Vai trò | Đường dẫn |
| --- | --- | --- |
| **Hiến pháp & Tech Stack** | Quy ước bắt buộc cho toàn team & AI coding tools | [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md), [`AGENTS.md`](../../AGENTS.md) |
| **Kế hoạch Sprint & Task** | Danh sách `T-001..T-083`, phân công, lịch và DoD | [`sprint-plan.md`](sprint-plan.md) |
| **Đặc tả gốc (Docs)** | SRS, FRD, NFR, Business Rules, Use Cases, ERD, API Contract | [`docs/README.md`](../README.md) |
| **Đặc tả theo Feature (`specs/`)** | `spec.md`, `plan.md`, `tasks.md` cho từng feature (Spec Kit) | [`specs/README.md`](../../specs/README.md) |
| **Kiểm thử & Truy vết** | 212 test case (mã `TC-001..TC-273`, có chỗ trống theo `CR-14`), hướng dẫn test, registry tự động | [`testing-and-quality.md`](testing-and-quality.md), [`testing-guide.md`](testing-guide.md), [`traceability.json`](traceability.json) |

**Tech stack đã chốt:**
- **Backend:** Node.js + Express + TypeScript + Prisma + Vitest (deploy trên **Railway**).
- **Frontend:** Vite + React + TypeScript + Vitest (deploy trên **Vercel**).
- **Database:** PostgreSQL (local qua **Docker Compose**; cloud trên **Supabase**).
- **E2E & CI/CD:** Playwright + GitHub Actions (`.github/workflows/ci.yml`, `.github/workflows/secret-scan.yml`).

---

## 2. Quy trình 5 bước cho mỗi Task (`T-xxx`)

### Bước 1: Nhận task & Kiểm tra Spec (`specs/`)
1. Xem task `T-xxx` được giao trong [`sprint-plan.md`](sprint-plan.md) (hoặc Google Sheet `02 Sprint Planning`), kiểm tra cột `Dependencies` và `Definition of Done`.
2. Mở thư mục `specs/<NNN-feature>/` tương ứng (VD: `specs/001-auth/` cho `T-014`, `T-015`).
   - Đọc `spec.md` (yêu cầu `FR-*`, `BR-*`, kịch bản nghiệm thu kèm mã AC, ví dụ `AC2-US-CLS-01`), `plan.md` (API/file cần tạo), `tasks.md` (danh sách việc nhỏ).
   - Đối chiếu các `TC-xxx` liên quan trong [`testing-and-quality.md`](testing-and-quality.md).
3. Nếu chuẩn bị làm một feature mới chưa có trong `specs/` (VD: sang Sprint 2 làm `F06`, `F07`), chạy chuỗi lệnh Spec Kit **`/speckit-specify` → `/speckit-plan` → `/speckit-tasks`** và để Product Owner (`Vũ`) duyệt `spec.md` trước khi code. Mã AC lấy từ [`user-stories.md`](../requirements/user-stories.md); tiêu chí nào chưa có thì thêm vào đó trước rồi mới ghi vào spec.

### Bước 2: Tách nhánh & Triển khai theo `tasks.md`
1. Luôn kéo `main` mới nhất và tạo nhánh riêng (tuyệt đối không code trực tiếp lên `main`):
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/<tên-task-ngắn>
   ```
2. Bật DB local nếu làm Backend: `docker compose up -d`.
3. Thực hiện lần lượt các mục trong `specs/<NNN-feature>/tasks.md` (có thể tự code hoặc chạy `/speckit-implement` để AI đọc `AGENTS.md` + `constitution.md` và làm theo `tasks.md`).
4. Hoàn thành mục nào thì đánh dấu `- [x]` vào `tasks.md` trong cùng Pull Request.
5. Nếu phát hiện spec chưa rõ hoặc cần đổi nghiệp vụ: trao đổi với PO/nhóm để chốt, ghi vào [`change-decision-log.md`](change-decision-log.md) (`CR-xx`/`D-xx`), và cập nhật đồng bộ tài liệu trước khi sửa code (không tự ý làm lệch spec). Mọi chỉnh sửa trên BR (`business-rules.md`), UC (`use-case-specification.md`), US (`user-stories.md`) và `specs/*/spec.md` **phải ghi đủ 2 tầng History**: dòng lịch sử ngay dưới mục bị sửa + bảng `## History` tổng hợp ở cuối file.

### Bước 3: Viết Test & Cập nhật Traceability *(Bắt buộc theo Testing Guide)*
Chi tiết mẫu code và lệnh chạy xem tại **[`testing-guide.md`](testing-guide.md)**. Tóm tắt quy trình bắt buộc trong PR:
1. **Viết test đúng nơi:**
   - Backend (`Vitest + Supertest`): `backend/src/modules/<module>/__tests__/UC-<nn>-<mô-tả>/US-<MODULE>-<nn>-<mô-tả>.test.ts` *(bắt buộc cho mọi task Backend; coverage phần nghiệp vụ `>= 60%`)*.
   - Frontend (`Vitest + Testing Library`): cùng cách chia trong `frontend/src/features/<feature>/__tests__/`.
   - E2E (`Playwright`, `1280×720`): `e2e/tests/UC-<nn>-<mô-tả>.spec.ts`.
   - Test kỹ thuật dùng chung cho nhiều US nằm ngay trong `__tests__/`, đặt tên theo file code.
2. **Gắn tag truy vết:** `describe` ghi `[UC][US][FR]`, từng `it`/`test` ghi đúng một `[TC-xxx]` và `[AC<n>-<US>]` của TC đó, ví dụ `[TC-093][AC3-US-CLS-01] còn bài đang mở: không cho lưu trữ`. Chỉ test E2E được ghi nhiều TC. Test kỹ thuật trong file của US ghi `[TECH]`. **Không dùng `.skip()`, `.only()`, `.fixme()`**.
3. **Cập nhật [`traceability.json`](traceability.json):** Đổi `status` của `TC-xxx` từ `"pending"` → `"implemented"` và điền đường dẫn file test vào `"tests"` và AC của TC vào `"ac"` (`null` nếu là TC phi chức năng); ghi cùng AC đó vào cột `Related AC` trong [`testing-and-quality.md`](testing-and-quality.md).
4. **Chạy kiểm tra toàn bộ ở máy trước khi push:**
   ```bash
   npm --prefix backend run lint && npm --prefix backend run build && npm --prefix backend run test:coverage
   npm --prefix frontend run lint && npm --prefix frontend run build && npm --prefix frontend run test:coverage
   npm --prefix e2e test
   node scripts/check-traceability.mjs
   ```

### Bước 4: Mở Pull Request, Vượt cổng CI & Review
1. Push nhánh và mở Pull Request vào `main`, phần mô tả ghi rõ mã task, FR và TC liên quan (VD: `Task: T-016 | Covers: FR-CLS-01..06, TC-005`).
2. Chờ **5 job CI tự động** chạy xanh trên GitHub Actions:
   - `Secret scan` (`gitleaks` — chặn lộ `.env` / secrets)
   - `Test Traceability Check` (`node scripts/check-traceability.mjs`)
   - `Backend` (`prisma validate`, `prisma generate`, `lint`, `build`, `test:coverage`)
   - `Frontend` (`lint`, `build`, `test:coverage`)
   - `E2E` (`playwright test`)
3. Có **ít nhất 1 thành viên khác review & approve** → bấm **Merge pull request** → **Delete branch**.
   - Khi merge vào `main`, **Vercel** tự deploy `frontend/` và **Railway** tự deploy `backend/`.

### Bước 5: Nghiệm thu & Cập nhật Google Sheet
1. Trên Google Sheet **`02 Sprint Planning`**: cập nhật `Task Status` của `T-xxx` → **`Done`**.
2. Trên Google Sheet **`09 Testing & Quality`**: cập nhật `Test Status` (`Pass` / `Fail`), `Actual Result`, thông tin bug nếu có, và PO xác nhận `Acceptance Status = Accepted`.

---

## 3. Làm việc với Spec Kit & AI Coding Tools

Repository đã tích hợp sẵn **Spec Kit** cho 3 công cụ AI mà nhóm sử dụng:
- **Antigravity & Codex:** `.agents/skills/speckit-*` (Antigravity dùng `/speckit-*`, Codex dùng `$speckit-*`).
- **Claude Code:** `.claude/skills/speckit-*` (dùng `/speckit-*`).

Thứ tự lệnh khi làm 1 feature mới:
`/speckit-specify` → `/speckit-clarify` *(nếu cần)* → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` *(nếu cần)* → `/speckit-implement`.

> **Lưu ý:** Code do AI tạo ra vẫn do thành viên sở hữu task chịu trách nhiệm: phải đọc hiểu, tự chạy test tại máy và giải trình được khi PR review.

---

## 4. Sơ đồ quy trình tham khảo từ giai đoạn khởi tạo

*(Hai sơ đồ dưới đây được lưu từ tài liệu quy trình ban đầu trên Google Docs trước khi chốt công cụ GitHub Actions / Spec Kit / Vitest / Playwright).*

![2. The steps for one feature](../assets/develop-process-04-kix-u7xjmnjqzhiz.png)

![2. The steps for one feature](../assets/develop-process-30-kix-2dsdbockbtdd.png)

![3. With a coding assistant (optional)](../assets/develop-process-15-kix-p5t3pw2ddjdf.png)
