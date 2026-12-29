import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";

test.setTimeout(60_000);

// Dữ liệu riêng mỗi test/context, gọi AUTH thật; không mock route, không TRUNCATE DB.
async function actor(browser: Browser, baseURL: string, role: "TEACHER" | "STUDENT") {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const email = `${role.toLowerCase()}-${randomUUID()}@example.com`;
  const fullName = role === "TEACHER" ? "Cô Lan E2E" : "Học sinh E2E";
  const password = "TestPassword123!";
  const response = await context.request.post("/api/v1/auth/register", {
    headers: { Origin: new URL(baseURL).origin },
    data: { email, fullName, password, role },
  });
  expect(response.status()).toBe(201);
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(role === "TEACHER" ? /\/teacher\/classes$/ : /\/student$/);
  if (role === "STUDENT") {
    await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Lớp của tôi" }).click();
    await expect(page).toHaveURL(/\/student\/classes$/);
  }
  return { context, page, fullName };
}

async function createClass(page: Page, name: string) {
  await page.goto("/teacher/classes");
  await page.getByRole("button", { name: "Tạo lớp", exact: true }).click();
  await page.getByLabel("Tên lớp", { exact: true }).fill(name);
  await page.getByLabel("Band mục tiêu").fill("6.5"); // ClassInput yêu cầu band mục tiêu
  await page.getByRole("dialog", { name: "Tạo lớp mới" }).getByRole("button", { name: "Tạo lớp", exact: true }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  const code = page.getByTestId("join-code");
  await expect(code).toHaveText(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  return (await code.innerText()).trim();
}

async function join(page: Page, code: string, name: string) {
  await page.getByRole("button", { name: "Tham gia lớp", exact: true }).click();
  await page.getByLabel("Mã lớp 6 ký tự").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Xem trước lớp" }).click();
  const confirmation = page.getByRole("region", { name: "Xác nhận tham gia lớp" });
  await expect(confirmation).toContainText(name);
  await expect(confirmation).toContainText("Cô Lan E2E");
  // Chưa xác nhận thì lớp chưa xuất hiện trong danh sách đã tham gia.
  await expect(page.getByRole("region", { name: "Danh sách lớp", includeHidden: true }).getByRole("link", { name, exact: true, includeHidden: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Xác nhận tham gia" }).click();
  await expect(page.getByRole("region", { name: "Chi tiết lớp" }).getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Danh sách lớp" }).getByRole("link", { name, exact: true })).toBeVisible();
}

test("[FR-CLS-02][FR-CLS-03][TC-006][AC-002-02][AC-002-04][AC-002-05] preview, confirm, regenerate code, join several classes and keep existing membership", async ({ browser, baseURL }) => {
  const teacher = await actor(browser, baseURL!, "TEACHER");
  const student = await actor(browser, baseURL!, "STUDENT");
  try {
    const nameA = `Reading ${randomUUID().slice(0, 8)}`;
    const nameB = `Writing ${randomUUID().slice(0, 8)}`;
    const oldCode = await createClass(teacher.page, nameA);
    await join(student.page, oldCode, nameA);

    teacher.page.once("dialog", (dialog) => dialog.accept());
    await teacher.page.getByRole("button", { name: "Tạo lại mã", exact: true }).click();
    await expect(teacher.page.getByTestId("join-code")).not.toHaveText(oldCode);
    const newCode = (await teacher.page.getByTestId("join-code").innerText()).trim();
    expect(newCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);

    await student.page.getByRole("button", { name: "Tham gia lớp", exact: true }).click();
    await student.page.getByLabel("Mã lớp 6 ký tự").fill(oldCode);
    await student.page.getByRole("button", { name: "Xem trước lớp" }).click();
    await expect(student.page.getByRole("alert")).toContainText("Mã lớp không hợp lệ");
    await expect(student.page.getByRole("region", { name: "Danh sách lớp", includeHidden: true })
      .getByRole("link", { name: nameA, exact: true, includeHidden: true })).toHaveCount(1);

    // UC-03 luồng 2b: mã mới của lớp đã tham gia → báo đã tham gia, không tạo ghi danh thứ hai.
    await student.page.getByLabel("Mã lớp 6 ký tự").fill(newCode);
    await student.page.getByRole("button", { name: "Xem trước lớp" }).click();
    await student.page.getByRole("button", { name: "Xác nhận tham gia" }).click();
    await expect(student.page.getByText("Bạn đã tham gia lớp này.", { exact: true })).toBeVisible();
    await expect(student.page.getByRole("region", { name: "Chi tiết lớp" }).getByRole("heading", { name: nameA, exact: true })).toBeVisible();

    const codeB = await createClass(teacher.page, nameB);
    await join(student.page, codeB, nameB);
    const list = student.page.getByRole("region", { name: "Danh sách lớp" });
    await expect(list.getByRole("link", { name: nameA, exact: true })).toBeVisible();
    await expect(list.getByRole("link", { name: nameB, exact: true })).toBeVisible();
    await student.page.reload();
    await expect(list.getByRole("link", { name: nameA, exact: true })).toBeVisible();
    await expect(list.getByRole("link", { name: nameB, exact: true })).toBeVisible();
  } finally { await teacher.context.close(); await student.context.close(); }
});

test("[FR-CLS-05][FR-CLS-06][TC-007][AC-002-10][AC-002-11] validate session, show schedule of all enrolled classes and open meeting link", async ({ browser, baseURL }, testInfo) => {
  const teacher = await actor(browser, baseURL!, "TEACHER");
  const student = await actor(browser, baseURL!, "STUDENT");
  try {
    const suffix = randomUUID().slice(0, 8);
    const day = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const nameA = `Reading ${suffix}`;
    const nameB = `Writing ${suffix}`;
    for (const [name, start, end, url] of [
      [nameA, "18:00", "19:00", "https://meet.google.com/abc-defg-hij"],
      [nameB, "20:00", "21:00", "https://zoom.us/j/123456789"],
    ]) {
      const code = await createClass(teacher.page, name);
      await join(student.page, code, name);
      await teacher.page.getByRole("button", { name: "Buổi học", exact: true }).click();
      await teacher.page.getByRole("button", { name: "Thêm buổi học", exact: true }).click();
      await teacher.page.getByLabel("Bắt đầu", { exact: true }).fill(`${day}T${start}`);
      await teacher.page.getByLabel("Kết thúc", { exact: true }).fill(`${day}T${start}`);
      await teacher.page.getByLabel("Link phòng học", { exact: true }).fill(url);
      await teacher.page.getByRole("button", { name: "Tạo buổi học", exact: true }).click();
      await expect(teacher.page.getByText("Giờ kết thúc phải sau giờ bắt đầu.", { exact: true })).toBeVisible();
      await teacher.page.getByLabel("Kết thúc", { exact: true }).fill(`${day}T${end}`);
      await teacher.page.getByRole("button", { name: "Tạo buổi học", exact: true }).click();
      await expect(teacher.page.getByText("Đã tạo buổi học. Học sinh trong lớp có thể xem lịch.", { exact: true })).toBeVisible();
      // US-CLS-05 AC1: buổi học hiện trong lịch của lớp (API-06).
      await expect(teacher.page.getByRole("region", { name: "Lịch buổi học của lớp" }).getByRole("link", { name: new RegExp(`^Vào phòng học ${name} lúc `) })).toHaveAttribute("href", url);
    }
    await student.page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Lịch học", exact: true }).click();
    const schedule = student.page.getByRole("region", { name: "Buổi học sắp tới" });
    const reading = schedule.getByRole("link", { name: new RegExp(`^Vào phòng học ${nameA} lúc `) });
    const writing = schedule.getByRole("link", { name: new RegExp(`^Vào phòng học ${nameB} lúc `) });
    await expect(reading).toBeVisible(); await expect(writing).toBeVisible();
    const items = student.page.getByRole("region", { name: "Buổi học sắp tới" }).getByRole("listitem");
    await expect(items.nth(0)).toContainText(nameA);
    await expect(items.nth(1)).toContainText(nameB);
    await expect(reading).toHaveAttribute("target", "_blank");
    await expect(reading).toHaveAttribute("rel", "noopener noreferrer");
    await expect(writing).toHaveAttribute("href", "https://zoom.us/j/123456789");
    await teacher.page.screenshot({ path: testInfo.outputPath("teacher-class.png"), fullPage: true });
    await student.page.screenshot({ path: testInfo.outputPath("student-classes.png"), fullPage: true });
    // Chặn website bên ngoài, chỉ kiểm tra click mở đúng URL; API ứng dụng vẫn chạy thật.
    await student.context.route("https://meet.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<title>Meeting link test</title>" }));
    const opened = student.context.waitForEvent("page");
    await reading.click();
    const popup = await opened;
    await expect(popup).toHaveURL("https://meet.google.com/abc-defg-hij");
    await popup.close();
  } finally { await teacher.context.close(); await student.context.close(); }
});
