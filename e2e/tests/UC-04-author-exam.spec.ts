import { randomUUID } from "node:crypto";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

test.setTimeout(90_000);

// Mỗi test tạo Teacher riêng qua AUTH thật; không mock API, không TRUNCATE DB (giống classroom.spec.ts).
async function teacher(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const email = `teacher-${randomUUID()}@example.com`;
  const password = "TestPassword123!";
  const response = await context.request.post("/api/v1/auth/register", {
    headers: { Origin: new URL(baseURL).origin },
    data: { email, fullName: "Cô Lan E2E", password, role: "TEACHER" },
  });
  expect(response.status()).toBe(201);
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/teacher\/classes$/);
  return { context, page };
}

/** Tạo đề qua giao diện (API-18) và chờ mở trình soạn đề. */
async function createExam(page: Page, title: string, skill: "Reading" | "Writing") {
  await page.getByRole("link", { name: "Đề thi" }).click();
  await expect(page).toHaveURL(/\/teacher\/exams$/);
  await page.getByLabel("Tiêu đề đề thi").fill(title);
  await page.getByRole("button", { name: `+ Tạo đề ${skill}` }).click();
  await expect(page).toHaveURL(/\/teacher\/exams\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Tiêu đề đề thi")).toHaveValue(title);
}

const question = (page: Page, n: number) => page.getByRole("article", { name: `Câu ${n}`, exact: true });

/** Seed đề Reading 13 câu Điền từ qua API-18 + API-21; câu 9 chưa có đáp án (UC-04 kịch bản 2). */
async function seedThirteenQuestionExam(context: BrowserContext, baseURL: string) {
  const origin = new URL(baseURL).origin;
  const created = await context.request.post("/api/v1/exams", {
    headers: { Origin: origin, "Idempotency-Key": randomUUID() },
    data: { title: `Reading Mock 02 ${randomUUID().slice(0, 8)}`, skill: "READING" },
  });
  expect(created.status()).toBe(201);
  const { data } = (await created.json()) as { data: { examId: string; title: string } };
  const questions = Array.from({ length: 13 }, (_, i) => ({
    id: randomUUID(),
    type: "GAP_FILL",
    content: `Teenagers need about ___ hours of sleep (${i + 1}).`,
    wordLimit: 2,
    acceptedAnswers: i === 8 ? [] : ["nine"],
  }));
  const saved = await context.request.put(`/api/v1/exams/${data.examId}/draft`, {
    headers: { Origin: origin },
    data: {
      passages: [{
        id: randomUUID(),
        title: "Teenage sleep",
        content: "A  Teenagers sleep later than adults.\n\nB  Schools start early.",
        groups: [{ id: randomUUID(), instructions: "Complete the sentences. Write NO MORE THAN TWO WORDS.", questions }],
      }],
    },
  });
  expect(saved.status()).toBe(200);
  return data;
}

test.describe("[UC-04][US-EXM-02][US-EXM-05][US-EXM-04][FR-EXM-01][FR-EXM-02][FR-EXM-04][FR-EXM-03] soạn và xuất bản đề", () => {
  test("[TC-008][TC-118][AC1-US-EXM-02][AC2-US-EXM-02] Reading form changes with the question type and new questions inherit it", async ({ browser, baseURL }) => {
    const { context, page } = await teacher(browser, baseURL!);
    await createExam(page, `Reading Mock ${randomUUID().slice(0, 8)}`, "Reading");

    await page.getByRole("button", { name: "+ Thêm passage" }).first().click();
    await page.getByLabel("Tiêu đề passage 1").fill("Farming on the Rooftops");
    const passageText = "A  Flat roofs were empty spaces.\n\nB  That attitude began to shift in the early 2000s.";
    await page.getByLabel("Nội dung passage 1").fill(passageText);
    await page.getByLabel("Hướng dẫn của nhóm Câu 1").fill("Choose the correct letter, A, B, C or D.");

    // Câu 1: Multiple Choice, nhập lựa chọn và đáp án.
    const q1 = question(page, 1);
    await q1.getByLabel("Câu hỏi").fill("What were early rooftops used for?");
    await q1.getByLabel("Câu 1: lựa chọn A").fill("Nothing");
    await q1.getByLabel("Câu 1: lựa chọn B").fill("Gardens");
    await q1.getByLabel("Câu 1: đáp án đúng là A").check();

    // Câu mới lấy dạng của câu liền trước.
    await page.getByRole("button", { name: "+ Thêm câu · Multiple Choice" }).click();
    await expect(page.getByLabel("Dạng câu 2")).toHaveValue("MULTIPLE_CHOICE");

    // Đổi câu 2 (chưa có dữ liệu) sang TFNG: không hỏi; form có ô nhận định, biến thể và 3 nút đáp án, không còn lựa chọn A–D.
    await page.getByLabel("Dạng câu 2").selectOption("TRUE_FALSE_NOT_GIVEN");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    const q2 = question(page, 2);
    await expect(q2.getByLabel("Nhận định")).toBeVisible();
    await expect(q2.getByRole("button", { name: "True / False / NG" })).toHaveAttribute("aria-pressed", "true");
    await expect(q2.getByRole("button", { name: "Yes / No / NG" })).toBeVisible();
    for (const answer of ["TRUE", "FALSE", "NOT GIVEN"]) await expect(q2.getByRole("button", { name: answer, exact: true })).toBeVisible();
    await expect(q2.getByLabel(/lựa chọn A/)).toHaveCount(0);
    await q2.getByLabel("Nhận định").fill("City planners worried about long supply chains.");
    await q2.getByRole("button", { name: "TRUE", exact: true }).click();

    await page.getByRole("button", { name: "+ Thêm câu · True/False/Not Given" }).click();
    await expect(page.getByLabel("Dạng câu 3")).toHaveValue("TRUE_FALSE_NOT_GIVEN");

    // Đổi câu đã có dữ liệu thì phải xác nhận (BR-EXM-03).
    await page.getByLabel("Dạng câu 2").selectOption("GAP_FILL");
    const dialog = page.getByRole("alertdialog", { name: "Đổi câu 2 sang Điền từ?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Giữ dạng cũ" }).click();
    await expect(page.getByLabel("Dạng câu 2")).toHaveValue("TRUE_FALSE_NOT_GIVEN");
    await expect(q2.getByLabel("Nhận định")).toHaveValue("City planners worried about long supply chains.");

    await page.getByLabel("Dạng câu 3").selectOption("GAP_FILL");
    const q3 = question(page, 3);
    await q3.getByLabel("Câu có chỗ trống").fill("Some councils give ___ to owners of green roofs.");
    await q3.getByLabel("Tối đa (từ)").fill("2");
    const answers = q3.getByLabel(/Cách điền được chấp nhận/);
    await answers.fill("tax reductions");
    await answers.press("Enter");

    // Đổi thứ tự: câu 3 lên trên thì số câu đánh lại liên tục (FR-EXM-05).
    await page.getByRole("button", { name: "Đưa câu 3 lên" }).click();
    await expect(page.getByLabel("Dạng câu 2")).toHaveValue("GAP_FILL");
    await expect(page.getByLabel("Dạng câu 3")).toHaveValue("TRUE_FALSE_NOT_GIVEN");

    await page.getByRole("button", { name: "Lưu nháp" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Đã lưu nháp" })).toBeVisible();

    // Tải lại: nội dung passage giữ nguyên xuống dòng, thứ tự và dạng câu đúng như đã lưu.
    await page.reload();
    await expect(page.getByLabel("Nội dung passage 1")).toHaveValue(passageText);
    await expect(page.getByLabel("Dạng câu 1")).toHaveValue("MULTIPLE_CHOICE");
    await expect(page.getByLabel("Dạng câu 2")).toHaveValue("GAP_FILL");
    await expect(page.getByLabel("Dạng câu 3")).toHaveValue("TRUE_FALSE_NOT_GIVEN");
    await expect(question(page, 2).getByText("tax reductions")).toBeVisible();
    await expect(question(page, 1).getByLabel("Câu 1: đáp án đúng là A")).toBeChecked();

    // Đủ đáp án thì xuất bản được.
    await page.getByRole("button", { name: "Xuất bản" }).click();
    await expect(page.getByRole("button", { name: "Đã xuất bản" })).toBeDisabled();
    await context.close();
  });

  test("[TC-010][AC1-US-EXM-05] Publishing an exam with question 9 missing its answer is blocked and question 9 is flagged", async ({ browser, baseURL }) => {
    const { context, page } = await teacher(browser, baseURL!);
    const exam = await seedThirteenQuestionExam(context, baseURL!);
    await page.goto(`/teacher/exams/${exam.examId}`);
    await expect(page.getByLabel("Tiêu đề đề thi")).toHaveValue(exam.title);

    await page.getByRole("button", { name: "Xuất bản" }).click();
    const alert = page.getByRole("alert").filter({ hasText: "Chưa xuất bản được" });
    await expect(alert).toContainText("Đề vẫn ở trạng thái Nháp");
    const q9 = question(page, 9);
    await expect(q9).toHaveClass(/has-issue/);
    await expect(q9).toContainText("Câu 9: thiếu đáp án được chấp nhận.");
    await expect(question(page, 8)).not.toHaveClass(/has-issue/);
    await expect(q9).toBeInViewport();
    await expect(page.locator(".exam-editor-head").getByText("Nháp", { exact: true })).toBeVisible();

    // Server vẫn giữ DRAFT.
    const list = await context.request.get("/api/v1/exams?status=DRAFT");
    const drafts = (await list.json()) as { data: Array<{ examId: string }> };
    expect(drafts.data.map((e) => e.examId)).toContain(exam.examId);

    // Bổ sung đáp án câu 9 rồi xuất bản: tự lưu nháp trước, sau đó xuất bản thành công.
    const answers = q9.getByLabel(/Cách điền được chấp nhận/);
    await answers.fill("nine");
    await answers.press("Enter");
    await page.getByRole("button", { name: "Xuất bản" }).click();
    await expect(page.getByRole("button", { name: "Đã xuất bản" })).toBeDisabled();
    await expect(q9).not.toHaveClass(/has-issue/);
    await context.close();
  });

  test("[TC-009][TC-122][TC-131][AC1-US-EXM-04][AC2-US-EXM-04][AC4-US-EXM-05] Writing Task 2 defaults to 250 words, cannot publish an empty prompt, then publishes", async ({ browser, baseURL }) => {
    const { context, page } = await teacher(browser, baseURL!);
    await createExam(page, `Writing Task 2 ${randomUUID().slice(0, 8)}`, "Writing");
    await expect(page.getByLabel("Số từ tối thiểu")).toHaveValue("250");
    await expect(page.getByText("Write at least 250 words.")).toBeVisible();

    await page.getByRole("button", { name: "Xuất bản" }).click();
    await expect(page.getByText("Đề bài không được rỗng.")).toBeVisible();

    const prompt = "Some people believe universities should focus on academic skills.\n\nDiscuss both views and give your own opinion.";
    await page.getByLabel("Đề bài").fill(prompt);
    await page.getByLabel("Số từ tối thiểu").fill("");
    await page.getByRole("button", { name: "Xuất bản" }).click();
    await expect(page.getByRole("button", { name: "Đã xuất bản" })).toBeDisabled();

    await page.reload();
    await expect(page.getByLabel("Đề bài")).toHaveValue(prompt);
    await expect(page.getByLabel("Số từ tối thiểu")).toHaveValue("250");

    await page.getByRole("link", { name: "Về danh sách đề" }).click();
    await page.getByRole("button", { name: "Đã xuất bản" }).click();
    await expect(page.getByRole("region", { name: "Danh sách đề" }).getByRole("link", { name: /^Writing Task 2/ })).toBeVisible();
    await context.close();
  });
});
