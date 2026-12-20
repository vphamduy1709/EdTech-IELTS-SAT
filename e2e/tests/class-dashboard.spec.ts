import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { mutate, signIn } from "../fixtures/reading-assignment";

async function enrollStudent(request: APIRequestContext, origin: string, code: string, number: number) {
  const response = await request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      email: `dashboard-${randomUUID()}@example.com`,
      fullName: `Học sinh ${number}`,
      password: "TestPassword123!",
      role: "STUDENT",
    },
  });
  expect(response.status()).toBe(201);
  const enrollment = await request.post("/api/v1/classes/join", { headers: { Origin: origin }, data: { code } });
  expect(enrollment.status()).toBe(200);
  return (await response.json()).data.user.id as string;
}

test("[FR-DSH-02][FR-DSH-04][NFR-PERF-04][TC-037] thống kê lớp 50 học sinh × 20 bài và tải CSV", async (
  { browser, baseURL, playwright },
  testInfo,
) => {
  test.setTimeout(150_000);
  const origin = new URL(baseURL!).origin;
  const { context, page } = await signIn(browser, origin, "TEACHER");
  const student = await playwright.request.newContext({ baseURL: origin });
  try {
    const cls = await mutate<{ id: string; joinCode: string }>(context, origin, "/classes", {
      name: "IELTS Writing Foundation", description: "Lớp luyện Writing Task 2", targetBand: 6.5,
    }, 201);
    const deadline = new Date(Date.now() + 3_600_000).toISOString();
    const opensAt = new Date(Date.now() - 60_000).toISOString();
    const assignments: Array<{ id: string; title: string }> = [];
    for (let index = 1; index <= 20; index += 1) {
      const title = `Writing Task 2 · Bài ${String(index).padStart(2, "0")}`;
      const { examId } = await mutate<{ examId: string }>(context, origin, "/exams", { title, skill: "WRITING" }, 201);
      await mutate(context, origin, `/exams/${examId}/draft`, { prompt: "Discuss both views.", minWords: 250 }, 200, "PUT");
      await mutate(context, origin, `/exams/${examId}/publish`, undefined, 200);
      const { id } = await mutate<{ id: string }>(context, origin, "/assignments", {
        classId: cls.id, examId, opensAt, deadline, durationMinutes: 30,
      }, 201);
      assignments.push({ id, title });
    }

    const studentId = await enrollStudent(student, origin, cls.joinCode, 1);
    const [graded, pending] = assignments;
    for (const { id } of [graded, pending]) {
      const opened = await student.post(`/api/v1/assignments/${id}/attempts`, {
        headers: { Origin: origin }, data: { operationKey: randomUUID() },
      });
      expect(opened.status()).toBe(201);
      const { attemptId } = (await opened.json()).data;
      const submitted = await student.post(`/api/v1/attempts/${attemptId}/submit`, {
        headers: { Origin: origin }, data: { operationKey: randomUUID(), submissionType: "MANUAL", changes: [] },
      });
      expect(submitted.status()).toBe(200);
      const scores = ["TR", "CC", "LR", "GRA"].map(criterion => ({
        criterion, score: id === graded.id ? 6.5 : 9, comment: "",
      }));
      if (id === graded.id) {
        await mutate(context, origin, `/attempts/${attemptId}/writing-grade/publish`, { scores }, 200);
      } else {
        await mutate(context, origin, `/attempts/${attemptId}/writing-grade/draft`, { scores }, 200, "PUT");
      }
    }
    // Mỗi nhóm giữ cookie riêng của học sinh vừa đăng ký để chạy song song mà không ghi danh nhầm tài khoản.
    await Promise.all(Array.from({ length: 4 }, async (_, offset) => {
      const actor = await playwright.request.newContext({ baseURL: origin });
      try {
        for (let number = 2 + offset; number <= 50; number += 4) {
          await enrollStudent(actor, origin, cls.joinCode, number);
        }
      } finally {
        await actor.dispose();
      }
    }));

    await page.goto(`/teacher/classes/${cls.id}`);
    const dashboardTab = page.getByRole("button", { name: "Thống kê", exact: true });
    await expect(dashboardTab).toBeVisible();
    const dashboardResponse = page.waitForResponse(res => res.url().endsWith(`/classes/${cls.id}/dashboard`));
    const start = performance.now();
    await dashboardTab.click();
    const table = page.getByRole("table", { name: "Thống kê theo bài đã giao" });
    await expect(table.getByRole("row")).toHaveCount(21);
    expect(performance.now() - start).toBeLessThan(1_000);
    expect((await dashboardResponse).status()).toBe(200);

    const gradedRow = table.getByRole("row", { name: new RegExp(graded.title) });
    await expect(gradedRow.getByRole("cell")).toHaveText(["1/50", "2%", "6,5"]);
    const pendingRow = table.getByRole("row", { name: new RegExp(pending.title) });
    await expect(pendingRow.getByRole("cell")).toHaveText(["1/50", "2%", "—"]);
    await expect(table.getByText("0/50", { exact: true })).toHaveCount(18);
    await page.screenshot({ path: testInfo.outputPath("class-dashboard.png") });

    const csvResponse = page.waitForResponse(res => res.url().endsWith(`/classes/${cls.id}/scores.csv`));
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Xuất CSV", exact: true }).click();
    expect((await csvResponse).status()).toBe(200);
    const file = await download;
    expect(file.suggestedFilename()).toBe(`class-${cls.id}-scores.csv`);
    const rows = (await readFile((await file.path())!, "utf8")).trimEnd().split("\r\n");
    expect(rows).toHaveLength(1_001);
    expect(rows[0]).toBe("assignmentId,studentId,fullName,skill,submittedAt,band");
    const score = (assignmentId: string) => rows.find(row => row.startsWith(`${assignmentId},${studentId},"Học sinh 1",WRITING,`))?.split(",").at(-1);
    expect(score(graded.id)).toBe("6.5");
    expect(score(pending.id)).toBe("");

    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("button", { name: "Xuất CSV", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  } finally {
    await student.dispose();
    await context.close();
  }
});
