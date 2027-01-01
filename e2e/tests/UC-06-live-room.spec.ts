import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { assignReading, login, signIn } from "../fixtures/reading-assignment";

interface Timing {
  attemptId: string;
  startedAt: string;
  endsAt: string;
  serverNow: string;
  resumed: boolean;
}

type Answer = { questionId: string; value: string };
type Status = Timing & { status: string; answers: Answer[] };

const input = (page: Page, number: number) => page.getByRole("textbox", { name: new RegExp(`^${number} `) });
const timer = (page: Page) => page.getByRole("timer", { name: "Thời gian còn lại" });

async function openExam(page: Page, assignmentId: string, resume = false) {
  await page.goto(`/student/assignments/${assignmentId}`);
  const button = page.getByRole("button", { name: resume ? "Tiếp tục làm bài" : "Bắt đầu làm bài", exact: true });
  await expect(button).toBeVisible({ timeout: 10_000 });
  const response = page.waitForResponse(res => res.url().endsWith(`/assignments/${assignmentId}/attempts`) && res.request().method() === "POST", { timeout: 15_000 });
  await button.click();
  const start = await response;
  expect(start.status()).toBe(resume ? 200 : 201);
  const timing: Timing = (await start.json()).data;
  expect(timing.resumed).toBe(resume);
  await expect(input(page, 1)).toBeEditable();
  return timing;
}

async function attemptStatus(context: BrowserContext, attemptId: string): Promise<Status> {
  const result = await context.request.get(`/api/v1/attempts/${attemptId}/status`);
  expect(result.status()).toBe(200);
  return (await result.json()).data;
}

function secondsOf(text: string) {
  const [minutes, seconds] = text.split(":").map(Number);
  return minutes * 60 + seconds;
}

async function checkTimer(page: Page, attemptId: string) {
  const status = await attemptStatus(page.context(), attemptId);
  const expected = Math.ceil((Date.parse(status.endsAt) - Date.parse(status.serverNow)) / 1000);
  expect(Math.abs(secondsOf(await timer(page).innerText()) - expected)).toBeLessThanOrEqual(2);
}

async function localAnswers(page: Page, attemptId: string, expected: Answer[]) {
  return page.evaluate(({ attemptId, expected }) => new Promise<boolean>((resolve, reject) => {
    const open = indexedDB.open("edtech-exam-room");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains("drafts")) { db.close(); resolve(false); return; }
      const records = db.transaction("drafts").objectStore("drafts").getAll();
      records.onerror = () => { db.close(); reject(records.error); };
      records.onsuccess = () => {
        const saved = records.result.filter(row => row.attemptKey.endsWith(`:${attemptId}`));
        db.close();
        resolve(expected.every(answer => saved.some(row =>
          row.questionId === answer.questionId && row.answer.kind === "reading" && row.answer.value === answer.value,
        )));
      };
    };
  }), { attemptId, expected });
}

async function serverAnswers(context: BrowserContext, attemptId: string, expected: Answer[], timeout = 10_000) {
  await expect.poll(async () => {
    const status = await attemptStatus(context, attemptId);
    return expected.every(answer => status.answers.some(row => row.questionId === answer.questionId && row.value === answer.value));
  }, { timeout, intervals: [100, 250, 500] }).toBe(true);
}

test.describe("[UC-06][US-TAKE-01][US-TAKE-04][US-TAKE-05][US-TAKE-06][US-TAKE-07][FR-TAKE-04][NFR-TIME-01][FR-TAKE-06][NFR-REL-01][NFR-REL-02][FR-TAKE-07][NFR-REL-03][FR-TAKE-08] phòng thi thật", () => {
  test("[TC-158][TC-017][TC-178][AC3-US-TAKE-01][AC1-US-TAKE-04][AC7-US-TAKE-05] đồng hồ phòng thi thật theo server và cảnh báo mốc 5 phút", async ({ browser, baseURL }) => {
    test.setTimeout(70_000);
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    try {
      const assignment = await assignReading(teacher.context, student.context, origin, 315_000);
      // Cài đồng hồ giả trước khi mở trang để setFixedTime không làm performance.now() nhảy về 0.
      await student.page.clock.install();
      const attempt = await openExam(student.page, assignment.id);
      expect(attempt.endsAt).toBe(assignment.deadline);
      expect(secondsOf(await timer(student.page).innerText())).toBeGreaterThan(300);
      await checkTimer(student.page, attempt.attemptId);
      await student.page.clock.setFixedTime(new Date(Date.now() - 1_800_000));
      // Đồng hồ phòng thi vẽ lại mỗi 250ms: chờ qua ít nhất một nhịp để không đọc số cũ.
      await student.page.waitForTimeout(500);
      await checkTimer(student.page, attempt.attemptId);
      await expect(timer(student.page).locator("..")).toHaveClass(/exam-timer--warning/, { timeout: 22_000 });
      expect(secondsOf(await timer(student.page).innerText())).toBeLessThanOrEqual(300);
      await student.context.setOffline(true);
      await expect(student.page.getByRole("alert")).toContainText("Cần kết nối lại trước khi hết giờ");
    } finally {
      await student.context.close();
      await teacher.context.close();
    }
  });

  test("[TC-019][TC-020][TC-021][TC-022][AC1-US-TAKE-05][AC2-US-TAKE-05][AC1-US-TAKE-06][AC1-US-TAKE-07] lưu, mất mạng, khôi phục và nộp Reading qua phòng thi thật", async (
    { browser, baseURL }, testInfo,
  ) => {
    test.setTimeout(100_000);
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    const secondDevice = await browser.newContext({ baseURL: origin, viewport: { width: 1280, height: 720 } });
    const { page, context } = student;
    try {
      const assignment = await assignReading(teacher.context, context, origin);
      const original = await openExam(page, assignment.id);
      const answers = assignment.questionIds.slice(0, 10).map(questionId => ({ questionId, value: "bridge" }));
      for (let index = 1; index <= 5; index += 1) await input(page, index).fill("bridge");
      const lastOnlineEdit = performance.now();
      await expect.poll(() => localAnswers(page, original.attemptId, answers.slice(0, 5)),
        { timeout: 1_000, intervals: [50, 100] }).toBe(true);
      await serverAnswers(context, original.attemptId, answers.slice(0, 5), Math.max(1, 10_000 - (performance.now() - lastOnlineEdit)));

      await context.setOffline(true);
      await expect(page.getByText("Đang offline – bài vẫn được lưu trên máy")).toBeVisible();
      for (let index = 6; index <= 10; index += 1) await input(page, index).fill("bridge");
      await expect.poll(() => localAnswers(page, original.attemptId, answers),
        { timeout: 1_000, intervals: [50, 100] }).toBe(true);
      await page.screenshot({ path: testInfo.outputPath("offline.png") });
      await context.setOffline(false);
      await serverAnswers(context, original.attemptId, answers);

      await page.reload();
      for (let index = 1; index <= 10; index += 1) await expect(input(page, index)).toHaveValue("bridge");
      await checkTimer(page, original.attemptId);
      const secondPage = await secondDevice.newPage();
      await login(secondPage, student.email, student.password);
      await expect(secondPage).toHaveURL(/\/student$/);
      const resumed = await openExam(secondPage, assignment.id, true);
      expect(resumed).toMatchObject({
        attemptId: original.attemptId, startedAt: original.startedAt, endsAt: original.endsAt,
      });
      for (let index = 1; index <= 10; index += 1) await expect(input(secondPage, index)).toHaveValue("bridge");
      await checkTimer(secondPage, original.attemptId);
      await input(secondPage, 1).fill("road");
      answers[0] = { ...answers[0], value: "road" };
      await serverAnswers(secondDevice, original.attemptId, answers);
      await page.reload();
      await expect(input(page, 1)).toHaveValue("road");
      await checkTimer(page, original.attemptId);

      await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText("3 câu chưa trả lời");
      await dialog.getByRole("button", { name: "Làm tiếp" }).click();
      expect((await attemptStatus(context, original.attemptId)).status).toBe("IN_PROGRESS");
      await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
      const submission = page.waitForResponse(res => res.url().endsWith(`/attempts/${original.attemptId}/submit`));
      await dialog.getByRole("button", { name: "Nộp bài", exact: true }).click();
      expect((await submission).status()).toBe(200);
      await expect(page.getByRole("heading", { name: "Đã nộp bài" })).toBeVisible();
      await expect(page.getByText(/Câu đúng 9 \/ 13/)).toBeVisible();
      await page.getByRole("link", { name: "Xem kết quả", exact: true }).click();
      await expect(page.getByRole("region", { name: "Điểm Reading" })).toContainText("9 / 13");
      expect((await attemptStatus(context, original.attemptId)).status).toBe("SUBMITTED");
    } finally {
      await secondDevice.close();
      await context.close();
      await teacher.context.close();
    }
  });
});
