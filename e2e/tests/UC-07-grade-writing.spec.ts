import { expect, test } from "@playwright/test";
import { signIn, mutate, exam } from "../fixtures/writing-assignment";

test.setTimeout(60_000);

test.describe("[UC-07][US-GRD-03][US-GRD-04][US-TAKE-03][US-TAKE-07][FR-TAKE-05][FR-GRD-02][FR-GRD-03][FR-GRD-05] chấm và công bố Writing", () => {
  test("[TC-018][TC-185][TC-188][TC-027][TC-029][TC-211][AC1-US-TAKE-03][AC1-US-TAKE-07][AC2-US-TAKE-07][AC2-US-GRD-03][AC1-US-GRD-04] làm Writing, chấm từ danh sách nộp đến công bố", async ({ browser, baseURL }, testInfo) => {
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    const { page, context } = teacher;
    try {
      const cls = await mutate(context, origin, "/classes", { name: "Writing", description: "", targetBand: 6 }, 201);
      await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
      const assignment = await mutate(context, origin, "/assignments", {
        classId: cls.id, examId: await exam(context, origin, "Writing Task 2"),
        opensAt: new Date(Date.now() - 60_000).toISOString(),
        deadline: new Date(Date.now() + 3600_000).toISOString(), durationMinutes: 45,
      }, 201);
      await student.page.goto(`/student/assignments/${assignment.id}`);
      const startResponse = student.page.waitForResponse(r => r.url().endsWith(`/assignments/${assignment.id}/attempts`));
      await student.page.getByRole("button", { name: "Bắt đầu làm bài", exact: true }).click();
      const started = await startResponse;
      expect(started.status()).toBe(201);
      const start = (await started.json()).data;
      const essay = "Some students prefer practical courses.";
      const path = `/attempts/${start.attemptId}`;
      await expect(student.page.getByText("Discuss both views.")).toBeVisible();
      const editor = student.page.getByRole("textbox", { name: "Bài luận của bạn" });
      await editor.fill(essay);
      await expect(student.page.getByLabel("Số từ", { exact: true })).toContainText("5 / 250 từ tối thiểu");
      await student.page.getByRole("button", { name: "Nộp bài", exact: true }).click();
      const confirm = student.page.getByRole("dialog");
      await expect(confirm).toContainText("5 / 250 từ");
      await expect(confirm).toContainText("Bài viết chưa đạt số từ tối thiểu");
      const submitted = student.page.waitForResponse(r => r.url().endsWith(path + "/submit"));
      await confirm.getByRole("button", { name: "Nộp bài", exact: true }).click();
      expect((await submitted).status()).toBe(200);
      await student.page.getByRole("link", { name: "Xem kết quả", exact: true }).click();
      await expect(student.page.getByRole("heading", { name: "Bài Writing đang chờ chấm" })).toBeVisible();
      await page.goto(`/teacher/assignments/${assignment.id}/submissions`);
      await page.getByRole("link", { name: "Chấm bài" }).click();
      const left = page.getByRole("region", { name: "Bài làm" });
      await expect(left).toContainText(essay);
      await expect(left).toContainText("5 từ");
      const right = page.getByRole("region", { name: "Phiếu chấm" });
      expect((await right.boundingBox())!.x).toBeGreaterThanOrEqual((await left.boundingBox())!.x + (await left.boundingBox())!.width);
      const publish = page.getByRole("button", { name: "Công bố", exact: true });
      const criteria = ["TR", "CC", "LR", "GRA"];
      const bands = ["6.5", "6.5", "6.0", "6.0"];
      for (const [i, key] of criteria.entries()) {
        await expect(publish).toBeDisabled();
        const input = page.getByLabel("Điểm " + key);
        await input.fill("6.25");
        await expect(page.getByRole("button", { name: "Lưu nháp" })).toBeDisabled();
        for (const boundary of ["0", "9"]) {
          await input.fill(boundary);
          await expect(page.getByRole("button", { name: "Lưu nháp" })).toBeEnabled();
        }
        await input.fill(bands[i]);
        await page.getByLabel("Nhận xét " + key).fill("Feedback " + key);
      }
      await page.getByRole("button", { name: "Lưu nháp" }).click();
      await expect(page.getByText("Đã lưu nháp")).toBeVisible();
      await page.reload();
      await expect(page.getByText("Đã lưu nháp")).toBeVisible();
      for (const [i, key] of criteria.entries()) {
        await expect(page.getByLabel("Điểm " + key)).toHaveValue(bands[i]);
        await expect(page.getByLabel("Nhận xét " + key)).toHaveValue("Feedback " + key);
      }
      await page.screenshot({ path: testInfo.outputPath("grading.png") });
      await student.page.goto(`/student/attempts/${start.attemptId}/result`);
      await expect(student.page.getByRole("heading", { name: "Bài Writing đang chờ chấm" })).toBeVisible();
      await expect(student.page.getByText("Feedback TR")).toHaveCount(0);
      await publish.click();
      const response = page.waitForResponse(r => r.url().endsWith(path + "/writing-grade/publish"));
      await page.getByRole("button", { name: "Xác nhận công bố" }).click();
      expect((await (await response).json()).data).toMatchObject({ status: "PUBLISHED", overallBand: 6.5 });
      await expect(page.getByText("Đã công bố")).toBeVisible();
      await page.reload();
      await expect(page.getByText("Đã công bố")).toBeVisible();
      await expect(page.getByText("6.5", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Điểm TR")).toBeDisabled();
      await page.getByRole("link", { name: /Danh sách nộp bài/ }).click();
      await expect(page.getByRole("link", { name: "Xem bài" })).toBeVisible();
      expect((await student.context.request.get("/api/v1" + path + "/writing-work")).status()).toBe(403);
      await student.page.getByRole("button", { name: "Tải lại kết quả" }).click();
      await expect(student.page.getByRole("heading", { name: "Band Writing" })).toBeVisible();
      for (const [index, key] of criteria.entries()) {
        const criterion = student.page.getByRole("article").filter({ hasText: `Feedback ${key}` });
        await expect(criterion).toContainText(bands[index]);
      }
      await expect(student.page.locator(".student-result-band")).toHaveText("6.5");
    } finally {
      await teacher.context.close();
      await student.context.close();
    }
  });
});
