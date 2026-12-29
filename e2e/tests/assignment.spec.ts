import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";

test.setTimeout(60_000);

async function signIn(browser: Browser, origin: string, role: "TEACHER" | "STUDENT") {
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

async function mutate(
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

async function exam(context: BrowserContext, origin: string, title: string, publish = true): Promise<string> {
  const { examId } = await mutate(context, origin, "/exams", { title, skill: "WRITING" }, 201);
  if (publish) {
    await mutate(context, origin, `/exams/${examId}/draft`, { prompt: "Discuss both views.", minWords: 250 }, 200, "PUT");
    await mutate(context, origin, `/exams/${examId}/publish`, undefined, 200);
  }
  return examId;
}

function localInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

test("[FR-ASG-01][FR-ASG-04][AC-004-01][AC-004-05] giáo viên giao đề đã xuất bản và xem học sinh chưa nộp", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const cls = await mutate(teacher.context, origin, "/classes", { name: "Lớp giao bài", description: "", targetBand: 6.5 }, 201);
    await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
    const examId = await exam(teacher.context, origin, "Writing Task 2 đã xuất bản");
    await exam(teacher.context, origin, "Writing Task 2 bản nháp", false);
    await teacher.page.goto(`/teacher/classes/${cls.id}`);
    // Nhãn phía Giáo viên theo wireframe T-013 là "Bài đã giao"; Học sinh vẫn là "Bài được giao".
    await expect(teacher.page.getByRole("navigation", { name: "Điều hướng chính" })
      .getByRole("link", { name: "Bài đã giao" })).toBeVisible();
    await teacher.page.getByRole("main").getByRole("link", { name: "Giao bài", exact: true }).click();
    await expect(teacher.page.getByRole("heading", { level: 1, name: "Giao bài" })).toBeVisible();
    const form = teacher.page.getByRole("form", { name: "Thông tin giao bài" });
    await expect(form.getByLabel("Lớp học")).toHaveValue(cls.id);
    await form.getByLabel("Đề đã xuất bản").selectOption(examId);
    await expect(form.getByRole("option", { name: /bản nháp/ })).toHaveCount(0);
    const summary = teacher.page.getByRole("complementary", { name: "Tóm tắt" });
    await expect(summary.getByText("1", { exact: true })).toHaveCount(2);
    const desktopForm = (await form.boundingBox())!;
    const desktopSummary = (await summary.boundingBox())!;
    expect(desktopSummary.x).toBeGreaterThanOrEqual(desktopForm.x + desktopForm.width);
    await teacher.page.setViewportSize({ width: 375, height: 812 });
    const menu = teacher.page.getByRole("button", { name: "Mở menu" });
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(teacher.page.getByRole("navigation", { name: "Điều hướng chính" })).toBeVisible();
    await teacher.page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    const mobileForm = (await form.boundingBox())!;
    const mobileSummary = (await summary.boundingBox())!;
    expect(mobileSummary.y).toBeGreaterThanOrEqual(mobileForm.y + mobileForm.height);
    expect(await teacher.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await teacher.page.setViewportSize({ width: 1280, height: 720 });
    const now = Date.now();
    const [openDay, openTime] = localInput(new Date(now - 60_000)).split("T");
    const [earlyDay, earlyTime] = localInput(new Date(now - 120_000)).split("T");
    await form.getByLabel("Ngày mở").fill(openDay);
    await form.getByLabel("Giờ mở").fill(openTime);
    await form.getByLabel("Ngày hết hạn").fill(earlyDay);
    await form.getByLabel("Giờ hết hạn").fill(earlyTime);
    await form.getByLabel("Thời lượng (phút)").fill("45");
    await form.getByRole("button", { name: "Giao bài", exact: true }).click();
    await expect(form.getByText("Hạn nộp phải sau thời điểm mở.")).toBeVisible();
    const [dueDay, dueTime] = localInput(new Date(now + 3_600_000)).split("T");
    await form.getByLabel("Ngày hết hạn").fill(dueDay);
    await form.getByLabel("Giờ hết hạn").fill(dueTime);
    let firstKey: string | undefined;
    await teacher.page.route(/\/api\/v1\/assignments$/, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      const key = route.request().headers()["idempotency-key"];
      if (firstKey) {
        expect(key).toBe(firstKey);
        return route.continue();
      }
      expect(key).toBeTruthy();
      firstKey = key;
      // Server đã ghi bài giao nhưng trình duyệt mất kết nối trước khi nhận phản hồi.
      expect((await route.fetch()).status()).toBe(201);
      await route.abort();
    });
    await form.getByRole("button", { name: "Giao bài", exact: true }).click();
    await expect(form.getByRole("alert").filter({ hasText: "Chưa nhận được kết quả giao bài" })).toBeVisible();
    await expect(form.getByLabel("Thời lượng (phút)")).toBeDisabled();
    await form.getByRole("button", { name: "Đóng", exact: true }).click();
    await teacher.page.getByRole("button", { name: "Tiếp tục giao bài", exact: true }).click();
    await form.getByRole("button", { name: "Thử lại", exact: true }).click();
    await expect(form).not.toBeVisible();
    await expect(teacher.page.getByRole("status").filter({ hasText: "Đã giao bài" })).toBeVisible();
    await expect(teacher.page.getByRole("link", { name: "Writing Task 2 đã xuất bản" })).toHaveCount(1);
    await teacher.page.getByRole("link", { name: "Writing Task 2 đã xuất bản" }).click();
    const studentRow = teacher.page.getByRole("row").filter({ hasText: student.fullName });
    await expect(studentRow).toContainText("Chưa nộp");
    await teacher.page.route(/\/api\/v1\/assignments\/[^/]+\/submissions\?/, async (route) => {
      const upstream = await route.fetch();
      const envelope = await upstream.json();
      Object.assign(envelope.data[0], {
        status: "SUBMITTED", submittedAt: new Date().toISOString(), band: 6.5, gradeStatus: "DRAFT",
      });
      await route.fulfill({ response: upstream, json: envelope });
    });
    await teacher.page.getByRole("button", { name: "Tải lại danh sách nộp" }).click();
    await expect(studentRow).toContainText("Đã nộp");
    await expect(studentRow).toContainText("6.5 (nháp)");
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});

test("[FR-ASG-03][TC-013][AC-004-03] học sinh thấy đủ năm trạng thái và cổng Bắt đầu theo phản hồi server", async ({ browser, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const teacher = await signIn(browser, origin, "TEACHER");
  const student = await signIn(browser, origin, "STUDENT");
  try {
    const cls = await mutate(teacher.context, origin, "/classes", { name: "Lớp kiểm tra trạng thái", description: "", targetBand: 6 }, 201);
    const now = Date.now();
    const states = [
      { title: "Bài sắp mở", status: "NOT_OPEN", label: "Chưa mở", start: 3_600_000, end: 7_200_000 },
      { title: "Bài đang mở", status: "OPEN", label: "Đang mở", start: -60_000, end: 3_600_000 },
      { title: "Bài đã nộp", status: "SUBMITTED", label: "Đã nộp", start: -7_200_000, end: -3_600_000 },
      { title: "Bài đã chấm", status: "GRADED", label: "Đã chấm", start: -7_200_000, end: -3_600_000 },
      { title: "Bài quá hạn", status: "OVERDUE", label: "Quá hạn", start: -7_200_000, end: -3_600_000 },
    ];
    const assigned: Array<(typeof states)[number] & { id: string }> = [];
    for (const entry of states) {
      const examId = await exam(teacher.context, origin, entry.title);
      const row = await mutate(teacher.context, origin, "/assignments", {
        classId: cls.id,
        examId,
        opensAt: new Date(now + entry.start).toISOString(),
        deadline: new Date(now + entry.end).toISOString(),
        durationMinutes: 45,
      }, 201);
      assigned.push({ ...entry, id: row.id as string });
    }
    // Ghi danh sau khi bài đã được giao, vẫn thấy bài theo BR-ASG-07.
    await mutate(student.context, origin, "/classes/join", { code: cls.joinCode }, 200);
    await student.page.getByRole("navigation", { name: "Điều hướng chính" })
      .getByRole("link", { name: "Bài được giao" }).click();
    const card = (title: string) => student.page.getByRole("row", { name: title, exact: true });
    for (const entry of assigned.filter(({ status }) => !["SUBMITTED", "GRADED"].includes(status))) {
      await expect(card(entry.title)).toContainText(entry.label);
    }
    // T-027 chưa ghi Attempt thật. Chỉ bổ sung hai projection này vào response API thật.
    await student.page.route(/\/api\/v1\/assignments\?/, async (route) => {
      const upstream = await route.fetch();
      expect(upstream.ok()).toBe(true);
      const envelope = await upstream.json();
      const results = assigned.filter(({ status }) => status === "SUBMITTED" || status === "GRADED");
      for (const result of results) {
        const row = envelope.data.find((candidate: { id: string }) => candidate.id === result.id);
        expect(row.status).toBe("OVERDUE");
        Object.assign(row, { status: result.status, attemptId: randomUUID(), canStartOrResume: false });
      }
      await route.fulfill({ response: upstream, json: envelope });
    });
    await student.page.getByRole("button", { name: "Tải lại bài được giao" }).click();
    for (const entry of assigned) {
      await expect(card(entry.title).getByText(entry.label, { exact: true })).toBeVisible();
      if (entry.status === "SUBMITTED" || entry.status === "GRADED") {
        await expect(card(entry.title).getByRole("link", { name: "Xem kết quả" }))
          .toHaveAttribute("href", /\/student\/attempts\/[^/]+\/result$/);
        await expect(card(entry.title).getByRole("button", { name: "Bắt đầu", exact: true })).toHaveCount(0);
      } else {
        const start = card(entry.title).getByRole("button", { name: "Bắt đầu", exact: true });
        if (entry.status === "OPEN") await expect(start).toBeEnabled();
        else await expect(start).toBeDisabled();
      }
    }
    const filter = student.page.getByRole("group", { name: "Lọc theo trạng thái" });
    await filter.getByRole("button", { name: "Đang mở", exact: true }).click();
    await expect(card("Bài quá hạn")).toHaveCount(0);
    await card("Bài đang mở").getByRole("button", { name: "Bắt đầu", exact: true }).click();
    await expect(student.page.getByRole("heading", { name: "Bài đang mở", exact: true })).toBeVisible();
    await expect(student.page.getByText("Phòng làm bài chưa khả dụng.")).toBeVisible();
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});

test("[FR-GRD-02][TC-027] [FR-GRD-03][TC-027][AC-008-07][AC-008-08][AC-008-09] chấm Writing từ danh sách nộp đến công bố", async ({ browser, baseURL }, testInfo) => {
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
    const start = await mutate(student.context, origin, `/assignments/${assignment.id}/attempts`, {
      operationKey: randomUUID(),
    }, 201);
    const essay = "Some students prefer practical courses.";
    const path = `/attempts/${start.attemptId}`;
    await mutate(student.context, origin, path + "/submit", {
      operationKey: randomUUID(), submissionType: "MANUAL",
      changes: [{ clientId: randomUUID(), clientSeq: 1, anchorToken: start.anchorToken,
        elapsedMs: 0, questionId: start.exam.essayQuestionId, essay }],
    }, 200);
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
  } finally {
    await teacher.context.close();
    await student.context.close();
  }
});
