import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";

test.setTimeout(90_000);

async function signIn(browser: Browser, origin: string, role: "TEACHER" | "STUDENT") {
  const context = await browser.newContext({ baseURL: origin, viewport: { width: 1280, height: 720 } });
  const email = `result-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const registered = await context.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: { email, fullName: role === "TEACHER" ? "Giáo viên E2E" : "Học sinh E2E", password, role },
  });
  expect(registered.status()).toBe(201);
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(role === "TEACHER" ? /\/teacher\/classes$/ : /\/student$/);
  return { context, page };
}

async function mutate(context: BrowserContext, origin: string, path: string, data: object | undefined, status: number, method = "POST") {
  const response = await context.request.fetch(`/api/v1${path}`, {
    method, headers: { Origin: origin, "Idempotency-Key": randomUUID() }, data,
  });
  expect(response.status(), path).toBe(status);
  return (await response.json()).data;
}

test("[FR-GRD-01][FR-GRD-06][AC-008-04] submitted Reading shows a real result and keeps review locked before the server deadline", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const cls = await mutate(teacher.context, origin, "/classes", { name: "Lớp xem kết quả", description: "", targetBand: 6.5 }, 201);
    const exam = await mutate(teacher.context, origin, "/exams", { title: "Reading result E2E", skill: "READING" }, 201);
    const questions = Array.from({ length: 13 }, (_, i) => ({
      id: randomUUID(), type: "GAP_FILL", content: `Question ${i + 1}: The ___ opened.`, wordLimit: 2,
      acceptedAnswers: ["bridge"],
    }));
    await mutate(teacher.context, origin, `/exams/${exam.examId}/draft`, {
      passages: [{ id: randomUUID(), title: "Passage", content: "The bridge opened.", groups: [{
        id: randomUUID(), instructions: "Complete each sentence.", questions,
      }] }],
    }, 200, "PUT");
    await mutate(teacher.context, origin, `/exams/${exam.examId}/publish`, undefined, 200);
    const now = Date.now();
    const assignment = await mutate(teacher.context, origin, "/assignments", {
      classId: cls.id, examId: exam.examId, opensAt: new Date(now - 60_000).toISOString(),
      deadline: new Date(now + 600_000).toISOString(), durationMinutes: 10,
    }, 201);
    await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
    const opened = await mutate(student.context, origin, `/assignments/${assignment.id}/attempts`, { operationKey: randomUUID() }, 201);
    expect(JSON.stringify(opened)).not.toMatch(/"(?:correctAnswers|isCorrect|answerKey|key)"\s*:/);
    await mutate(student.context, origin, `/attempts/${opened.attemptId}/submit`, {
      operationKey: randomUUID(), changes: [], submissionType: "MANUAL",
    }, 200);
    const url = `/student/attempts/${opened.attemptId}/result`;
    await student.page.goto(url);
    await expect(student.page.getByRole("heading", { name: "Kết quả bài làm" })).toBeVisible();
    await expect(student.page.getByRole("region", { name: "Điểm Reading" })).toContainText("0 / 13");
    await expect(student.page.getByRole("region", { name: "Xem đáp án Reading" })).toContainText("Đáp án hiện sau deadline");
    await expect(student.page.getByRole("table")).toHaveCount(0);
    const review = await student.context.request.get(`/api/v1/attempts/${opened.attemptId}/reading-review`);
    expect(review.status()).toBe(409);
    expect((await review.json()).error.code).toBe("REVIEW_NOT_AVAILABLE");
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});
