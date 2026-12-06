import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test.setTimeout(60_000);

const PASSWORD = "TestPassword123!";

test("[FR-AUTH-01] register validates fields, keeps inputs on error, rejects duplicate email and routes by role", async ({ browser, baseURL }) => {
  const teacherEmail = `teacher-${randomUUID()}@example.com`;
  const studentEmail = `student-${randomUUID()}@example.com`;

  const teacherCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const duplicateCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const studentCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });

  try {
    const teacherPage = await teacherCtx.newPage();
    await teacherPage.goto("/register");

    // Validation lỗi mật khẩu < 8 ký tự (FR-AUTH-01): giữ họ tên & email, hiện lỗi tại ô mật khẩu.
    await teacherPage.getByLabel("Họ và tên", { exact: true }).fill("Cô Lan E2E");
    await teacherPage.getByLabel("Email", { exact: true }).fill(teacherEmail);
    await teacherPage.getByLabel("Mật khẩu", { exact: true }).fill("short");
    await teacherPage.getByLabel("Giáo viên", { exact: true }).check();
    await teacherPage.getByRole("button", { name: "Đăng ký", exact: true }).click();
    await expect(teacherPage.getByRole("alert")).toContainText("8 ký tự");
    await expect(teacherPage.getByLabel("Họ và tên", { exact: true })).toHaveValue("Cô Lan E2E");
    await expect(teacherPage.getByLabel("Email", { exact: true })).toHaveValue(teacherEmail);

    // Đăng ký Teacher hợp lệ -> chuyển sang /teacher/classes.
    await teacherPage.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await teacherPage.getByRole("button", { name: "Đăng ký", exact: true }).click();
    await expect(teacherPage).toHaveURL(/\/teacher\/classes$/);
    await expect(teacherPage.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Đề thi", exact: true })).toBeVisible();

    // Email trùng (khác hoa/thường) -> 409 báo lỗi tại ô email, giữ nguyên họ tên/email, xóa mật khẩu (BR-AUTH-01, BR-AUTH-03).
    const dupPage = await duplicateCtx.newPage();
    await dupPage.goto("/register");
    await dupPage.getByLabel("Họ và tên", { exact: true }).fill("Người Trùng Email");
    await dupPage.getByLabel("Email", { exact: true }).fill(teacherEmail.toUpperCase());
    await dupPage.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await dupPage.getByLabel("Học sinh", { exact: true }).check();
    await dupPage.getByRole("button", { name: "Đăng ký", exact: true }).click();
    await expect(dupPage.getByRole("alert")).toContainText(/đã được sử dụng/i);
    await expect(dupPage.getByLabel("Họ và tên", { exact: true })).toHaveValue("Người Trùng Email");
    await expect(dupPage.getByLabel("Email", { exact: true })).toHaveValue(teacherEmail.toUpperCase());
    await expect(dupPage.getByLabel("Mật khẩu", { exact: true })).toHaveValue("");

    // Đăng ký Student hợp lệ -> chuyển sang /student/classes và bị chặn khi vào route của Teacher.
    const studentPage = await studentCtx.newPage();
    await studentPage.goto("/register");
    await studentPage.getByLabel("Họ và tên", { exact: true }).fill("Học Sinh E2E");
    await studentPage.getByLabel("Email", { exact: true }).fill(studentEmail);
    await studentPage.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await studentPage.getByLabel("Học sinh", { exact: true }).check();
    await studentPage.getByRole("button", { name: "Đăng ký", exact: true }).click();
    await expect(studentPage).toHaveURL(/\/student\/classes$/);
    await expect(studentPage.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Lịch học", exact: true })).toBeVisible();

    await studentPage.goto("/teacher/classes");
    await expect(studentPage).toHaveURL(/\/student\/classes$/);
  } finally {
    await teacherCtx.close();
    await duplicateCtx.close();
    await studentCtx.close();
  }
});

test("[FR-AUTH-02][TC-002] login persists across reload, logout revokes session and blocks protected routes", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const studentEmail = `tc002-student-${randomUUID()}@example.com`;
  const teacherEmail = `tc002-teacher-${randomUUID()}@example.com`;

  const studentCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const teacherCtx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });

  try {
    // Tạo sẵn 2 tài khoản qua API thật.
    for (const [email, fullName, role] of [
      [studentEmail, "Minh Học Sinh", "STUDENT"],
      [teacherEmail, "Thầy Hùng", "TEACHER"],
    ] as const) {
      const reg = await studentCtx.request.post("/api/v1/auth/register", {
        headers: { Origin: origin },
        data: { email, fullName, password: PASSWORD, role },
      });
      expect(reg.status()).toBe(201);
    }
    await studentCtx.clearCookies();

    const page = await studentCtx.newPage();
    await page.goto("/login");

    // Sai mật khẩu -> lỗi chung, không lộ tài khoản tồn tại (BR-AUTH-06).
    await page.getByLabel("Email", { exact: true }).fill(studentEmail);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("WrongPassword123!");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveText("Email hoặc mật khẩu không đúng.");

    // Đăng nhập đúng -> vào /student/classes và giữ phiên sau khi F5 reload.
    await page.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page).toHaveURL(/\/student\/classes$/);
    await expect(page.getByText("Minh Học Sinh", { exact: true })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/student\/classes$/);
    await expect(page.getByText("Minh Học Sinh", { exact: true })).toBeVisible();

    // Lưu lại cookie HttpOnly trước khi đăng xuất để kiểm tra thu hồi phiên phía server (BR-AUTH-05).
    const beforeCookies = await studentCtx.cookies();
    const sessionCookie = beforeCookies.find((c) => c.name === "session");
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie!.httpOnly).toBe(true);

    // Đăng xuất -> POST /api/v1/auth/logout trả 204, chuyển về /login và xóa cookie phiên.
    const logoutResPromise = page.waitForResponse(
      (res) => res.url().endsWith("/api/v1/auth/logout") && res.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
    const logoutRes = await logoutResPromise;
    expect(logoutRes.status()).toBe(204);
    await expect(page).toHaveURL(/\/login$/);

    const afterCookies = await studentCtx.cookies();
    expect(afterCookies.find((c) => c.name === "session")?.value ?? "").toBe("");

    // Mở lại các trang cần đăng nhập sau logout -> bị đẩy về /login (TC-002).
    for (const protectedPath of ["/student", "/student/classes", "/student/assignments"]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login$/);
    }

    // Dùng lại cookie cũ gọi API bảo vệ -> server từ chối 401 UNAUTHENTICATED (BR-AUTH-05).
    const revokedRes = await studentCtx.request.get("/api/v1/classes", {
      headers: { Cookie: `session=${sessionCookie!.value}` },
    });
    expect(revokedRes.status()).toBe(401);

    // Kiểm tra tương tự với vai trò Teacher: đăng nhập -> đăng xuất -> chặn /teacher/classes.
    const teacherPage = await teacherCtx.newPage();
    await teacherPage.goto("/login");
    await teacherPage.getByLabel("Email", { exact: true }).fill(teacherEmail);
    await teacherPage.getByLabel("Mật khẩu", { exact: true }).fill(PASSWORD);
    await teacherPage.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(teacherPage).toHaveURL(/\/teacher\/classes$/);

    await teacherPage.getByRole("button", { name: "Đăng xuất", exact: true }).click();
    await expect(teacherPage).toHaveURL(/\/login$/);
    await teacherPage.goto("/teacher/classes");
    await expect(teacherPage).toHaveURL(/\/login$/);
  } finally {
    await studentCtx.close();
    await teacherCtx.close();
  }
});
