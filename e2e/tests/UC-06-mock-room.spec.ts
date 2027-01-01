import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  const email = `exam-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const registration = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: new URL(baseURL!).origin },
    data: { email, password, fullName: "Nguyễn Thị Thảo", role: "STUDENT" },
  });
  expect(registration.status()).toBe(201);
  await page.goto("/student/exam-room/reading");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/student$/);
});

test.describe("[UC-06][US-TAKE-02][US-TAKE-03][US-TAKE-07][FR-TAKE-02][FR-TAKE-03][FR-TAKE-10][FR-TAKE-05][FR-TAKE-08][NFR-REL-02] phòng thi với dữ liệu mẫu", () => {
  test("[TC-016][TC-168][TC-169][AC1-US-TAKE-02][AC2-US-TAKE-02] resize, scroll independently and navigate Reading states", async ({ page }) => {
    await page.goto("/student/exam-room/reading");
    const passage = page.getByRole("region", { name: "Bài đọc" });
    const questions = page.getByRole("region", { name: "Câu hỏi" });
    const divider = page.getByRole("separator");
    const before = (await passage.boundingBox())!.width;
    const handle = (await divider.boundingBox())!;
    await page.mouse.move(handle.x + handle.width / 2, handle.y + 50);
    await page.mouse.down();
    await page.mouse.move(handle.x + 130, handle.y + 50, { steps: 8 });
    await page.mouse.up();
    const wider = (await passage.boundingBox())!.width;
    expect(wider).toBeGreaterThan(before + 90);
    await divider.press("ArrowLeft");
    expect((await passage.boundingBox())!.width).toBeLessThan(wider);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([1280, 720]);

    await passage.evaluate((el) => { el.scrollTop = 180; });
    const passageScroll = await passage.evaluate((el) => el.scrollTop);
    expect(passageScroll).toBeGreaterThan(0);
    expect(await questions.evaluate((el) => el.scrollTop)).toBe(0);
    await questions.evaluate((el) => { el.scrollTop = 180; });
    expect(await questions.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await passage.evaluate((el) => el.scrollTop)).toBe(passageScroll);

    const nav = page.getByRole("navigation", { name: "Điều hướng câu hỏi" });
    await nav.getByRole("button", { name: "Câu 1, chưa trả lời", exact: true }).click();
    await page.getByRole("group", { name: /^1 / }).getByRole("radio").first().check();
    await page.getByRole("button", { name: "Đánh dấu xem lại câu 2", exact: true }).click();
    await expect(nav.getByRole("button", { name: "Câu 1, đã trả lời", exact: true })).toBeVisible();
    await expect(nav.getByRole("button", { name: "Câu 2, chưa trả lời, đánh dấu xem lại", exact: true })).toBeVisible();
    await expect(nav.getByRole("button", { name: "Câu 3, chưa trả lời", exact: true })).toBeVisible();
    await nav.getByRole("button", { name: "Câu 1, đã trả lời", exact: true }).click();
    await page.getByRole("button", { name: "Đánh dấu xem lại câu 1", exact: true }).click();
    await expect(nav.getByRole("button", { name: "Câu 1, đã trả lời, đánh dấu xem lại", exact: true })).toHaveCSS("background-color", "rgb(37, 99, 235)");

    await nav.getByRole("button", { name: "Câu 6, chưa trả lời", exact: true }).click();
    await nav.getByRole("button", { name: "Câu sau", exact: true }).click();
    await expect(page.getByRole("tab", { name: /Part 2/ })).toHaveAttribute("aria-selected", "true");
    await expect(nav.getByRole("button", { name: "Câu 7, chưa trả lời", exact: true })).toHaveAttribute("aria-current", "true");
    await expect(passage.getByRole("heading", { name: "Bringing rivers back to daylight" })).toBeVisible();
    await expect(questions.getByRole("heading", { name: "Câu 7", exact: true })).toBeFocused();
    const secondPart = page.getByRole("tab", { name: /Part 2/ });
    await secondPart.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: /Part 1/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /Part 1/ })).toBeFocused();
    await nav.getByRole("button", { name: "Câu 1, đã trả lời, đánh dấu xem lại", exact: true }).click();
    await expect(questions.getByRole("heading", { name: "Câu 1", exact: true })).toBeFocused();
    await expect(page.getByRole("group", { name: /^1 / }).getByRole("radio").first()).toBeChecked();
  });

  test("[TC-018][AC1-US-TAKE-03] update the Writing word count as the essay changes", async ({ page }) => {
    await page.goto("/student/exam-room/writing");
    const editor = page.getByRole("textbox", { name: "Bài luận của bạn" });
    const count = page.getByRole("status", { name: "Số từ" });
    await expect(count).toContainText("0 / 250 từ");
    await editor.pressSequentially("Cities need");
    await expect(count).toContainText("2 / 250 từ");
    await editor.fill("  Cities  need\npublic transport.  ");
    await expect(count).toContainText("4 / 250 từ");
    await expect(count).toContainText("Còn thiếu 246 từ");
    await expect(page.getByRole("progressbar")).toHaveAttribute("value", "4");
    await editor.fill(" \n ");
    await expect(count).toContainText("0 / 250 từ");
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([1280, 720]);
  });

  test("[TC-185][TC-186][AC1-US-TAKE-07] confirm or cancel a mock submission through the native dialog", async ({ page, context }) => {
    await page.goto("/student/exam-room/writing");
    const editor = page.getByRole("textbox", { name: "Bài luận của bạn" });
    await editor.fill("Public transport matters.");
    const submit = page.getByRole("button", { name: "Nộp bài", exact: true });
    await submit.click();
    const dialog = page.getByRole("dialog", { name: "Nộp bài Writing?" });
    await expect(dialog).toContainText("3 / 250 từ");
    await expect(dialog.getByRole("button", { name: "Làm tiếp" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(editor).toHaveValue("Public transport matters.");

    await context.setOffline(true);
    await expect(page.getByText(/Đang offline/)).toBeVisible();
    await editor.fill("Public transport matters to everyone.");
    await context.setOffline(false);
    await expect(page.getByText(/Đang offline/)).toBeHidden();
    await expect(editor).toHaveValue("Public transport matters to everyone.");

    await submit.click();
    await dialog.getByRole("button", { name: "Nộp bài", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Đã nộp bài mô phỏng" })).toBeVisible();
    await expect(editor).toHaveCount(0);
  });
});
