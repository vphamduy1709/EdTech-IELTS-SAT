import { randomUUID } from "node:crypto";
import { expect, type Browser, type Page } from "@playwright/test";

// Dữ liệu riêng mỗi test/context, gọi AUTH thật; không mock route, không TRUNCATE DB.
export async function actor(browser: Browser, baseURL: string, role: "TEACHER" | "STUDENT") {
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

export async function createClass(page: Page, name: string) {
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

export async function join(page: Page, code: string, name: string) {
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
