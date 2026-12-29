import { randomUUID } from "node:crypto";
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

export async function signIn(browser: Browser, origin: string, role: "TEACHER" | "STUDENT") {
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 1280, height: 720 } });
  const email = `reading-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const registered = await context.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: { email, fullName: role === "TEACHER" ? "Giáo viên E2E" : "Học sinh E2E", password, role },
  });
  expect(registered.status()).toBe(201);
  const page = await context.newPage();
  await login(page, email, password);
  await expect(page).toHaveURL(role === "TEACHER" ? /\/teacher\/classes$/ : /\/student$/);
  return { context, page, email, password };
}

export async function mutate<T = unknown>(
  context: BrowserContext, origin: string, path: string, data: object | undefined, status: number, method = "POST",
): Promise<T> {
  const response = await context.request.fetch(`/api/v1${path}`, {
    method, headers: { Origin: origin, "Idempotency-Key": randomUUID() }, data,
  });
  expect(response.status(), path).toBe(status);
  return (await response.json()).data;
}

export async function assignReading(teacher: BrowserContext, student: BrowserContext, origin: string, deadlineMs = 600_000) {
  const cls = await mutate<{ id: string; joinCode: string }>(teacher, origin, "/classes", {
    name: "Lớp Reading E2E", description: "", targetBand: 6.5,
  }, 201);
  const exam = await mutate<{ examId: string }>(teacher, origin, "/exams", {
    title: "Reading E2E", skill: "READING",
  }, 201);
  const questions = Array.from({ length: 13 }, (_, i) => ({
    id: randomUUID(), type: "GAP_FILL", content: `Question ${i + 1}: The ___ opened.`, wordLimit: 2,
    acceptedAnswers: ["bridge"],
  }));
  await mutate(teacher, origin, `/exams/${exam.examId}/draft`, {
    passages: [{ id: randomUUID(), title: "Passage", content: "The bridge opened.", groups: [{
      id: randomUUID(), instructions: "Complete each sentence.", questions,
    }] }],
  }, 200, "PUT");
  await mutate(teacher, origin, `/exams/${exam.examId}/publish`, undefined, 200);
  const now = Date.now();
  const deadline = new Date(now + deadlineMs).toISOString();
  const assignment = await mutate<{ id: string }>(teacher, origin, "/assignments", {
    classId: cls.id, examId: exam.examId, opensAt: new Date(now - 60_000).toISOString(),
    deadline, durationMinutes: 15,
  }, 201);
  await mutate(student, origin, "/classes/join", { code: cls.joinCode }, 200);
  return { id: assignment.id, deadline, questionIds: questions.map(({ id }) => id) };
}
