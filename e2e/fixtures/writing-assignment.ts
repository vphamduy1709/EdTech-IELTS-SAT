import { randomUUID } from "node:crypto";
import { expect, type Browser, type BrowserContext } from "@playwright/test";

export async function signIn(browser: Browser, origin: string, role: "TEACHER" | "STUDENT") {
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 1280, height: 720 } });
  const email = `assignment-${randomUUID()}@example.com`;
  const fullName = role === "TEACHER" ? "Giáo viên E2E" : "Học sinh E2E";
  const password = "TestPassword123!";
  const response = await context.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: { email, fullName, password, role },
  });
  expect(response.status()).toBe(201);
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(role === "TEACHER" ? /\/teacher\/classes$/ : /\/student$/);
  return { context, page, fullName };
}

export async function mutate(
  context: BrowserContext,
  origin: string,
  path: string,
  data: object | undefined,
  status: number,
  method = "POST",
) {
  const response = await context.request.fetch(`/api/v1${path}`, {
    method,
    headers: { Origin: origin, "Idempotency-Key": randomUUID() },
    data,
  });
  expect(response.status(), path).toBe(status);
  return (await response.json()).data;
}

export async function exam(context: BrowserContext, origin: string, title: string, publish = true): Promise<string> {
  const { examId } = await mutate(context, origin, "/exams", { title, skill: "WRITING" }, 201);
  if (publish) {
    await mutate(context, origin, `/exams/${examId}/draft`, { prompt: "Discuss both views.", minWords: 250 }, 200, "PUT");
    await mutate(context, origin, `/exams/${examId}/publish`, undefined, 200);
  }
  return examId;
}
