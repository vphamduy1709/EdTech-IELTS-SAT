# Testing Guide — EdTech IELTS & SAT (MVP)

Hướng dẫn viết, chạy và truy vết test cho toàn bộ thành viên nhóm (`Vũ`, `Quang`, `Khánh`, `Quân`) và các AI coding tools.

---

## 1. Các tầng kiểm thử & Công cụ

| Tầng test | Công cụ | Thư mục đặt file | Mục tiêu |
| --- | --- | --- | --- |
| **Backend Unit & Integration** | Vitest + Supertest | `backend/src/modules/<module>/__tests__/` (cách chia ở mục 2) | Logic nghiệp vụ (làm tròn band, sinh mã lớp), RBAC/ownership `401`/`403`/`404`, DB queries |
| **Frontend Unit & Component** | Vitest + Testing Library | `frontend/src/features/<feature>/__tests__/` (cách chia ở mục 2) | Validate form, word counter, local draft IndexedDB, ProtectedRoute |
| **End-to-End (E2E)** | Playwright (`1280×720`) | `e2e/tests/UC-<nn>-<mô-tả>.spec.ts` | Luồng người dùng thật trên trình duyệt (đăng nhập, soạn đề, thi offline/reload) |
| **Traceability & Security** | Node script + Gitleaks | `scripts/check-traceability.mjs`, `.github/workflows/secret-scan.yml` | Khớp User Story, AC, TC với test thật, không lộ secrets |

**Chỉ tiêu bắt buộc (`NFR-MNT-01`, `T-024`):**
- Độ phủ test phần xử lý nghiệp vụ đạt **≥ 60%**.
- Mọi task Backend (`T-014`, `T-016`, `T-018`, `T-020`...) bắt buộc có unit/integration test đi kèm trong PR.

---

## 2. Đặt tên, sắp xếp & truy vết test (Bắt buộc)

Nhóm làm việc theo chuỗi **UC → US → AC → TC → test**. Tên thư mục cho biết Use Case, tên file cho biết User Story, tên từng test cho biết TC và AC. Nhờ vậy khi một test đỏ, chỉ cần đọc tên là biết tiêu chí nào hỏng.

Quan hệ giữa các mã (`CR-13`): **một US có nhiều AC, một AC có nhiều TC, một TC thuộc tối đa một AC, một TC có thể có nhiều test.**

### 2.1 Mã AC

- Dạng `AC<n>-<US>`, ví dụ `AC2-US-CLS-01` là tiêu chí số 2 của US-CLS-01.
- Chỉ [`user-stories.md`](../requirements/user-stories.md) cấp mã. `specs/*/spec.md` và test dùng lại mã đó; cần tiêu chí mới thì thêm vào `user-stories.md` trước.
- Một AC thuộc đúng một US, nhưng có thể có nhiều kịch bản trong spec, nhiều TC và nhiều test.
- Luồng chính và luồng lỗi là các AC khác nhau khi luồng lỗi có quy tắc nghiệp vụ riêng hoặc người dùng thấy kết quả khác. Lỗi kỹ thuật như thiếu header, JSON hỏng không cần AC.
- Bỏ một AC thì không dùng lại số của nó.
- Gặp mã cũ dạng `AC-002-01`: tra [`ac-code-mapping.md`](ac-code-mapping.md).

### 2.2 Chia AC thành TC

- Mỗi AC có ít nhất một TC cho kết quả chính, thêm TC cho từng nguyên nhân lỗi hoặc kết quả khác nhau.
- Cùng nguyên nhân, chỉ khác giá trị nhập thì dùng một TC với `it.each`, gồm cả giá trị biên.
- TC phi chức năng hoặc nghiệm thu chung (ví dụ TC-031, TC-035) được để trống AC.
- Mã TC mới lấy số tiếp theo sau `TC-276`.
- Story chưa làm cũng đã có AC và TC (`CR-13`), trạng thái `pending`. Khi viết test thì dùng lại các mã đó.
- Business Rule cũng phải có TC: ghi TC kiểm BR đó vào `businessRules` trong `traceability.json`; phần nào của BR chưa có TC thì ghi ở `gap`.

Ví dụ với `AC3-US-CLS-01` (chặn lưu trữ khi còn bài mở): `TC-092` là còn lượt làm chưa đóng, `TC-093` là còn bài chưa qua deadline.

### 2.3 Thư mục và tên file

| Loại | Vị trí và tên | Ví dụ |
| --- | --- | --- |
| Backend, frontend: test của một US | `__tests__/UC-<nn>-<mô-tả>/US-<MODULE>-<nn>-<mô-tả>.test.ts(x)` | `UC-02-manage-class/US-CLS-01-manage-class.test.ts` |
| Backend, frontend: test kỹ thuật hoặc hàm dùng chung cho nhiều US | Ngay trong `__tests__/`, đặt tên theo file code được test | `writing-band.unit.test.ts`, `syncQueue.test.ts` |
| Dữ liệu và hàm dùng chung | `__tests__/helpers.ts` hoặc `<tên>-helpers.ts`; không chép lại ở từng file | `classroom/__tests__/helpers.ts` |
| E2E | `e2e/tests/UC-<nn>-<mô-tả>.spec.ts` | `UC-03-join-class.spec.ts` |

- Một US có thể có nhiều file, khác nhau ở phần mô tả: `US-TAKE-08-auto-close.test.ts`, `US-TAKE-08-grace-window.test.ts`.
- US thuộc nhiều UC thì chọn UC chính, ghi trong tiêu đề của story ở `user-stories.md`.
- Phần `<mô-tả>` viết tiếng Anh, chữ thường, nối bằng dấu gạch ngang.
- `smoke.spec.ts` không thuộc UC nào.
- Một file ứng với một US. Không tạo file riêng cho từng TC. Test của US khác thì chuyển sang file của US đó.
- File ngay trong `__tests__/` vẫn được chứa test có mã khi hàm dùng chung là nơi thực hiện AC, ví dụ `reading-scorer.unit.test.ts` kiểm `AC1-US-GRD-01`.

### 2.4 Tên `describe` và tên test

| Chỗ ghi | Mẫu | Ví dụ |
| --- | --- | --- |
| `describe` | `[UC][US][FR hoặc NFR] chủ đề` | `[UC-02][US-CLS-01][FR-CLS-01] tạo, sửa và lưu trữ lớp` |
| `it` unit, integration | `[TC][AC] tình huống: kết quả` | `[TC-093][AC3-US-CLS-01] còn bài đang mở: không cho lưu trữ` |
| `it` của TC phi chức năng | `[TC] ...` | `[TC-035] ...` |
| `it` kỹ thuật trong file US hoặc E2E | `[TECH] ...` | `[TECH] thiếu Idempotency-Key: trả 422` |
| `it` trong file kỹ thuật, không thuộc TC nào | Không cần mã | `từ chối ends_at trước started_at` |
| `test` E2E | `[TC]...[TC][AC]...[AC] luồng` | `[TC-008][TC-118][AC1-US-EXM-02][AC2-US-EXM-02] ...` |

1. **TC và AC ghi trên từng `it`/`test`, không ghi trên `describe`.** TC đứng trước, AC đứng sau.
2. Unit và integration test mang **đúng một TC và AC của TC đó**. Một test chứng minh hai TC thì tách thành hai test, giữ đủ các `expect`; phần chuẩn bị lặp lại đưa vào `helpers.ts`. Kiểm tra phụ (401, sai Origin) được để lại trong test nhưng không tính là bằng chứng cho TC khác.
3. Chỉ test E2E được mang nhiều TC, vì đi qua cả luồng. Chỉ khai TC khi test có `expect` cho kết quả của TC đó; các AC ghi phía sau phải đúng bằng AC của các TC đã khai.
4. **Test kỹ thuật** là test mà khi hỏng, người dùng không thấy quy tắc nghiệp vụ nào sai: ràng buộc database, header, rollback, hàm dùng chung, trạng thái đang tải. Đặt trong file kỹ thuật, hoặc ghi `[TECH]` nếu nằm trong file của US. Mã `[FR-…]`, `[NFR-…]` nếu có thì đứng sau `[TECH]`.
5. Không dùng `.skip()`, `.only()`, `.fixme()` (hoặc `xit`, `xtest`, `xdescribe`) trong file đã có tag TC hoặc AC.

### 2.5 Cập nhật [`traceability.json`](traceability.json) trong cùng Pull Request

Với mỗi TC đã có test, đổi `status` thành `"implemented"`, ghi đường dẫn file vào `tests` và AC của TC vào `ac` (`null` nếu TC không gắn AC nào):

```json
{
  "id": "TC-009",
  "requirements": ["FR-EXM-03"],
  "feature": "F03",
  "testType": "Integration",
  "plannedSprint": "S1",
  "status": "implemented",
  "tests": [
    "backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts",
    "e2e/tests/UC-04-author-exam.spec.ts"
  ],
  "ac": "AC1-US-EXM-04"
}
```

Ghi cùng AC đó vào cột `Related AC` của TC trong [`testing-and-quality.md`](testing-and-quality.md), `—` nếu không có.

AC đã có trong spec mà chưa có test thì khai trong `acStatus` với `status` là `pending` (hoặc `manual`) và `reason`. Có test rồi thì xóa dòng đó.

### 2.6 Ghi AC trong code sản phẩm

Ghi một dòng ngay trên hàm, component, hook hoặc khối xử lý chính của AC:

```ts
/** API-08: 204; archive lặp lại vẫn 204. */
// AC: AC2-US-CLS-01
export async function archiveClass(...) {
```

- Chỉ ghi AC, không ghi TC. AC luồng lỗi ghi ở nơi chặn: schema, policy hoặc service.
- Một AC có thể ghi ở nhiều nơi (ví dụ backend và frontend); một hàm có thể ghi nhiều AC, cách nhau bằng dấu phẩy.
- Không ghi ở hàm dùng chung (gọi API, định dạng ngày, component giao diện chung), trừ khi hàm đó là nơi quyết định tiêu chí, như `authenticate`.
- Chuyển logic sang hàm khác thì chuyển comment theo. Script chỉ biết mã có thật hay không, không biết comment có đúng chỗ, nên người review phải xem.

### 2.7 Tra từ AC sang code, test và ngược lại

Muốn biết một AC có những TC nào và nằm ở file test nào, xem mục "Ánh xạ User Story, AC và TC" ở cuối [`traceability-matrix.md`](traceability-matrix.md). Muốn biết một BR được kiểm bằng TC nào, xem mục "Ánh xạ Business Rule, AC và TC" ngay sau đó. Hai bảng này sinh tự động: sau khi sửa `user-stories.md`, `testing-and-quality.md` hoặc `traceability.json`, chạy `node scripts/generate-ac-tc-table.mjs` rồi commit cùng.

```bash
# AC này được xử lý ở đâu trong code?
git grep -n "AC: .*AC2-US-CLS-01" -- backend/src frontend/src

# AC này có những test nào?
git grep -n "AC2-US-CLS-01" -- backend frontend e2e

# User Story này có những file test nào?
git ls-files "*US-CLS-01*"

# Chạy riêng test của một AC (chạy trong backend/ hoặc frontend/)
npx vitest run -t "AC2-US-CLS-01"

# Chạy riêng test của một TC
npx vitest run -t "TC-093"
```

Tra từ Use Case hoặc Business Rule: xem hai bảng UC → BR và BR → UC trong [`traceability-matrix.md`](traceability-matrix.md). Bảng BR → UC ghi luôn User Story, từ đó tìm AC và TC. Thêm hoặc đổi BR thì cập nhật cả hai bảng trong cùng Pull Request.

Ngược lại, khi một test đỏ: AC trong tên test → tiêu chí cùng mã trong `user-stories.md` và `specs/` → comment `// AC:` cùng mã trong code để biết hàm cần xem.

`node scripts/check-traceability.mjs` (chạy trong CI) báo lỗi khi:

- test hoặc spec dùng AC chưa được cấp, mã cũ, hoặc tag sai dạng;
- TC hay AC nằm ở `describe`, hoặc sai thứ tự;
- test unit, integration có hơn một TC hoặc AC, hoặc có AC mà thiếu TC;
- AC trên test khác với `ac` của TC, hoặc tập AC của test E2E khác với AC của các TC được khai;
- test trong file của US hoặc E2E không có TC và không có `[TECH]`;
- TC có hơn một AC, hoặc AC không có TC nào;
- BR không có TC mà cũng không ghi `gap`, hoặc không TC nào của BR thuộc User Story có dẫn BR đó;
- file của một US nằm sai thư mục UC, hoặc AC không thuộc US của file;
- AC có trong spec nhưng không có test và không khai trong `acStatus`;
- `tests` trong `traceability.json` lệch với tag thật;
- code sản phẩm ghi AC chưa được cấp hoặc mã cũ, hoặc AC đã có test mà chưa có comment `// AC:` trong code;
- cột `Related AC` lệch với `ac`, để trống, hoặc ghi AC không có trong `user-stories.md`;
- bảng US → AC → TC trong `traceability-matrix.md` chưa sinh lại sau khi các file nguồn đổi;
- có BR chưa ánh xạ tới UC nào, thiếu UC hoặc User Story đã dẫn BR đó, hoặc hai bảng UC → BR và BR → UC không khớp nhau.

---

## 3. Mẫu code cho từng loại test

### 3.1 Backend Test (Vitest + Supertest)
Đặt tại `backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts`:

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../../../app.js";

describe("[UC-01][US-AUTH-03][FR-AUTH-03] quyền truy cập lớp học", () => {
  it("[TC-080][AC1-US-AUTH-03] học sinh mở lớp chưa tham gia: bị từ chối", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/v1/classes/00000000-0000-0000-0000-000000000000")
      .set("Cookie", "session=student-session-token");

    expect([401, 403, 404]).toContain(res.status);
  });
});
```

### 3.2 Frontend Test (Vitest + React Testing Library)
Đặt tại `frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import App from "../../../../App.tsx";

describe("[UC-01][US-AUTH-04][FR-AUTH-04] trang giới thiệu", () => {
  it("[TECH] mở trang lần đầu: thấy tiêu đề chính", () => {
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
Đặt tại `e2e/tests/UC-01-auth.spec.ts` (viewport mặc định `1280×720` trong `e2e/playwright.config.ts`):

```ts
import { expect, test } from "@playwright/test";

test.describe("[UC-01][US-AUTH-02][FR-AUTH-02] đăng nhập và đăng xuất", () => {
  test("[TC-002][AC1-US-AUTH-02] đăng xuất rồi mở trang cần đăng nhập: về trang đăng nhập", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("student@demo.com");
    await page.getByLabel("Mật khẩu").fill("Password123!");
    await page.getByRole("button", { name: "Đăng nhập" }).click();

    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.goto("/student");
    await expect(page).toHaveURL(/\/login/);
  });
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

# 5. Kiểm tra truy vết US, AC, TC <-> test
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
