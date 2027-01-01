import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

async function post(context: APIRequestContext, origin: string, path: string, data: object, status: number) {
  const response = await context.post(`/api/v1${path}`, {
    headers: { Origin: origin, "Idempotency-Key": randomUUID() },
    data,
  });
  expect(response.status(), path).toBe(status);
  return (await response.json()).data;
}

test.describe("[UC-09][US-DSH-01][FR-DSH-01] trang chủ học sinh", () => {
  test("[TC-030][AC1-US-DSH-01] học sinh thấy bài sắp đến hạn và buổi học của lớp mình", async ({ browser, page, baseURL }, testInfo) => {
    const origin = new URL(baseURL!).origin;
    const password = "TestPassword123!";
    const teacher = await browser.newContext({ baseURL });
    try {
      const teacherEmail = `home-teacher-${randomUUID()}@example.com`;
      const email = `home-student-${randomUUID()}@example.com`;
      await post(teacher.request, origin, "/auth/register", { email: teacherEmail, fullName: "Giáo viên E2E", password, role: "TEACHER" }, 201);
      await post(teacher.request, origin, "/auth/login", { email: teacherEmail, password }, 200);
      await post(page.request, origin, "/auth/register", { email, fullName: "Học sinh E2E", password, role: "STUDENT" }, 201);
      const classroom = await post(teacher.request, origin, "/classes", { name: "Lớp IELTS của tôi", description: "", targetBand: 6.5 }, 201);
      const outside = await post(teacher.request, origin, "/classes", { name: "Lớp IELTS khác", description: "", targetBand: 6.5 }, 201);
      const now = Date.now();
      const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
      for (const [cls, title] of [[classroom, "Writing luyện tập"], [outside, "Đề của lớp khác"]]) {
        const { examId } = await post(teacher.request, origin, "/exams", { title, skill: "WRITING" }, 201);
        const draft = await teacher.request.put(`/api/v1/exams/${examId}/draft`, {
          headers: { Origin: origin },
          data: { prompt: "Discuss both views.", minWords: 250 },
        });
        expect(draft.status()).toBe(200);
        await post(teacher.request, origin, `/exams/${examId}/publish`, {}, 200);
        await post(teacher.request, origin, "/assignments", {
          classId: cls.id, examId, opensAt: at(10), deadline: at(120), durationMinutes: 45,
        }, 201);
      }
      const session = { startsAt: at(180), endsAt: at(240), meetingUrl: "https://meet.google.com/abc-defg-hij" };
      await post(teacher.request, origin, `/classes/${outside.id}/sessions`, session, 201);
      await page.goto("/login");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
      await expect(page).toHaveURL(/\/student$/);
      await expect(page.getByText("Chưa có bài sắp đến hạn.")).toBeVisible();
      await expect(page.getByText("Chưa có buổi học sắp tới.")).toBeVisible();
      await page.getByRole("link", { name: "Nhập mã lớp" }).click();
      await expect(page.getByLabel("Mã lớp 6 ký tự")).toBeVisible();
      await post(page.request, origin, "/classes/join", { code: classroom.joinCode }, 200);
      await page.route(/\/api\/v1\/dashboard\/student-home$/, (route) => route.abort(), { times: 1 });
      await page.goto("/student");
      await expect(page.getByRole("alert")).toContainText("Không thể tải trang chủ.");
      const response = page.waitForResponse((res) => res.url().endsWith("/api/v1/dashboard/student-home"));
      await page.getByRole("button", { name: "Thử lại" }).click();
      expect((await response).status()).toBe(200);
      const assignments = page.getByRole("region", { name: "Bài sắp đến hạn" });
      await expect(assignments.getByRole("link", { name: "Writing luyện tập" })).toBeVisible();
      await expect(assignments.getByText("Chưa mở")).toBeVisible();
      await expect(assignments.getByText("Đề của lớp khác")).toHaveCount(0);
      const sessions = page.getByRole("region", { name: "Buổi học sắp tới" });
      await expect(sessions.getByText("Chưa có buổi học sắp tới.")).toBeVisible();
      await post(teacher.request, origin, `/classes/${classroom.id}/sessions`, session, 201);
      await page.reload();
      await expect(sessions.getByText("Lớp IELTS của tôi")).toBeVisible();
      await expect(sessions.getByText("Lớp IELTS khác")).toHaveCount(0);
      await expect(sessions.getByRole("link", { name: /Vào phòng học/ })).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
      const assignmentBox = (await assignments.boundingBox())!;
      const sessionBox = (await sessions.boundingBox())!;
      expect(sessionBox.x).toBeGreaterThanOrEqual(assignmentBox.x + assignmentBox.width);
      await page.screenshot({ path: testInfo.outputPath("student-home-desktop.png"), fullPage: true });
      await page.setViewportSize({ width: 375, height: 812 });
      expect((await sessions.boundingBox())!.y).toBeGreaterThan((await assignments.boundingBox())!.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    } finally {
      await teacher.close();
    }
  });
});
