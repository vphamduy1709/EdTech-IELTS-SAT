# Testing Guide — EdTech IELTS & SAT (MVP)

Hướng dẫn viết, chạy và truy vết test cho toàn bộ thành viên nhóm (`Vũ`, `Quang`, `Khánh`, `Quân`) và các AI coding tools.

---

## 1. Các tầng kiểm thử & Công cụ

| Tầng test | Công cụ | Thư mục đặt file | Mục tiêu |
| --- | --- | --- | --- |
| **Backend Unit & Integration** | Vitest + Supertest | `backend/src/modules/<module>/__tests__/*.test.ts` | Logic nghiệp vụ (làm tròn band, sinh mã lớp), RBAC/ownership `401`/`403`/`404`, DB queries |
| **Frontend Unit & Component** | Vitest + Testing Library | `frontend/src/features/<feature>/__tests__/*.test.tsx` | Validate form, word counter, local draft IndexedDB, ProtectedRoute |
| **End-to-End (E2E)** | Playwright (`1280×720`) | `e2e/tests/*.spec.ts` | Luồng người dùng thật trên trình duyệt (đăng nhập, soạn đề, thi offline/reload) |
| **Traceability & Security** | Node script + Gitleaks | `scripts/check-traceability.mjs`, `.github/workflows/secret-scan.yml` | Khớp `TC-001..TC-037` ↔ file test thật, không lộ secrets |

**Chỉ tiêu bắt buộc (`NFR-MNT-01`, `T-024`):**
- Độ phủ test phần xử lý nghiệp vụ đạt **≥ 60%**.
- Mọi task Backend (`T-014`, `T-016`, `T-018`, `T-020`...) bắt buộc có unit/integration test đi kèm trong PR.

---

## 2. Quy tắc gắn nhãn & Truy vết (Bắt buộc)

Mọi bài test kiểm chứng một Test Case trong [`testing-and-quality.md`](testing-and-quality.md) (`TC-001`..`TC-037`) **phải tuân thủ 3 quy tắc sau**:

1. **Gắn tag `[FR-*][TC-xxx]` hoặc `[NFR-*][TC-xxx]` vào tiêu đề `describe` hoặc `test`/`it`:**
   ```ts
   describe("[FR-AUTH-01][TC-001] User registration validation", () => { ... });
   ```
2. **Không dùng `.skip()`, `.only()`, `.fixme()`** (hoặc `xit`, `xtest`, `xdescribe`) trong các file test đã gắn mã truy vết.
3. **Cập nhật [`docs/planning/traceability.json`](traceability.json) trong cùng Pull Request:**
   Đổi `"status": "pending"` → `"status": "implemented"` và ghi đường dẫn file test tương đối từ gốc repo vào `"tests"`:
   ```json
   {
     "id": "TC-005",
     "requirements": ["FR-CLS-01", "FR-CLS-04"],
     "feature": "F02",
     "testType": "Integration",
     "plannedSprint": "S1",
     "status": "implemented",
     "tests": ["backend/src/modules/classroom/__tests__/classroom.test.ts"]
   }
   ```

---

## 3. Mẫu code cho từng loại test

### 3.1 Backend Test (Vitest + Supertest)
Đặt tại `backend/src/modules/<module>/__tests__/<name>.test.ts`:

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../app.js";

describe("[FR-AUTH-03][TC-003] Classroom access control", () => {
  it("rejects student accessing a class they have not joined", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/v1/classes/00000000-0000-0000-0000-000000000000")
      .set("Cookie", "session=student-session-token");

    expect([401, 403, 404]).toContain(res.status);
  });
});
```

### 3.2 Frontend Test (Vitest + React Testing Library)
Đặt tại `frontend/src/features/<feature>/__tests__/<name>.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import App from "../../../App.tsx";

describe("[FR-AUTH-01] App routing", () => {
  it("renders heading on initial load", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Giao đề, thi thử và chấm IELTS ở cùng một nơi" })).toBeInTheDocument();
  });
});
```

### 3.3 E2E Test (Playwright)
Đặt tại `e2e/tests/<feature>.spec.ts` (viewport mặc định `1280×720` trong `e2e/playwright.config.ts`):

```ts
import { expect, test } from "@playwright/test";

test("[FR-AUTH-02][TC-002] logout ends session and redirects to login", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("student@demo.com");
  await page.getByLabel("Mật khẩu").fill("Password123!");
  await page.getByRole("button", { name: "Đăng nhập" }).click();

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.goto("/student");
  await expect(page).toHaveURL(/\/login/);
});
```

*(Mẹo cho `T-036` — Test mất mạng trong phòng thi: dùng `await page.context().setOffline(true)` rồi thao tác tiếp và bật lại `setOffline(false)`).*

---

## 4. Các lệnh chạy kiểm tra tại máy (trước khi mở PR)

Chạy từ thư mục gốc `EdTech-IELTS-SAT/`:

```bash
# 1. Bật PostgreSQL local (nếu test Backend có đụng DB thật)
docker compose up -d

# 2. Kiểm tra Backend (Prisma + ESLint + TypeScript + Vitest coverage)
npm --prefix backend run prisma:validate
npm --prefix backend run lint
npm --prefix backend run build
npm --prefix backend run test:coverage

# 3. Kiểm tra Frontend (ESLint + Vite build + Vitest coverage)
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend run test:coverage

# 4. Kiểm tra E2E: cần PostgreSQL riêng cho E2E, backend đã migrate/seed/build và frontend đã build.
#    Playwright tự bật backend ở cổng 4000 và frontend preview ở cổng 4173 (xem e2e/README.md).
npm --prefix e2e test

# 5. Kiểm tra truy vết TC-xxx <-> file test
node scripts/check-traceability.mjs
```

### Lệnh hỗ trợ debug Playwright cho người mới
- **Tự ghi lại thao tác bấm tay thành code:** `npx --prefix e2e playwright codegen http://localhost:5173`
- **Chạy test kèm giao diện xem từng bước:** `npm --prefix e2e run test:ui`
- **Xem báo cáo lỗi & ảnh chụp màn hình:** `npm --prefix e2e run report`

---

## 5. Cập nhật kết quả lên Google Sheet (`09 Testing & Quality`)

Sau khi PR xanh CI và được merge vào `main`:
1. Mở tab **`09 Testing & Quality`** trên Google Sheet `Edtech SAT & IELTS`.
2. Tìm đúng dòng `TC-xxx`:
   - Nếu đạt: điền `Test Status = Pass`, ghi `Actual Result` (VD: `Vitest/Playwright pass trên PR #12`), và PO đổi `Acceptance Status = Accepted`.
   - Nếu lỗi: điền `Test Status = Fail`, ghi `Actual Result`, `Bug ID`, `Severity` (`Critical` / `High` / `Medium` / `Low`), `Fix Owner`, `Found in Sprint`. Sau khi sửa xong thì điền `Retest Status = Pass` và đổi `Test Status = Pass`.
