import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";
import { signIn, mutate, exam } from "../fixtures/writing-assignment";

test.setTimeout(60_000);

function localInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

async function submitWriting(context: BrowserContext, origin: string, id: string) {
  const { attemptId } = await mutate(context, origin, `/assignments/${id}/attempts`, { operationKey: randomUUID() }, 201);
  await mutate(context, origin, `/attempts/${attemptId}/submit`, {
    operationKey: randomUUID(), changes: [], submissionType: "MANUAL",
  }, 200);
  return attemptId as string;
}

const rubric = (score: number) => ["TR", "CC", "LR", "GRA"].map(criterion => ({ criterion, score, comment: "" }));

test.describe("[UC-05][US-ASG-01][US-ASG-04][US-ASG-03][FR-ASG-01][FR-ASG-04][FR-ASG-03] giao bài và theo dõi trạng thái", () => {
  test("[TC-012][TC-014][AC1-US-ASG-01][AC1-US-ASG-04] giáo viên giao đề đã xuất bản và xem học sinh chưa nộp", async ({ browser, baseURL }) => {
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
      const assignmentId = new URL(teacher.page.url()).pathname.split("/").at(-2)!;
      const attemptId = await submitWriting(student.context, origin, assignmentId);
      await mutate(teacher.context, origin, `/attempts/${attemptId}/writing-grade/draft`, { scores: rubric(6.5) }, 200, "PUT");
      await teacher.page.getByRole("button", { name: "Tải lại danh sách nộp" }).click();
      await expect(studentRow).toContainText("Đã nộp");
      await expect(studentRow).toContainText("6.5 (nháp)");
    } finally {
      await teacher.context.close();
      await student.context.close();
    }
  });

  test("[TC-013][AC1-US-ASG-03] học sinh thấy đủ năm trạng thái và cổng Bắt đầu theo phản hồi server", async ({ browser, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const teacher = await signIn(browser, origin, "TEACHER");
    const student = await signIn(browser, origin, "STUDENT");
    try {
      const cls = await mutate(teacher.context, origin, "/classes", { name: "Lớp kiểm tra trạng thái", description: "", targetBand: 6 }, 201);
      const now = Date.now();
      const states = [
        { title: "Bài sắp mở", status: "NOT_OPEN", label: "Chưa mở", start: 3_600_000, end: 7_200_000 },
        { title: "Bài đang mở", status: "OPEN", label: "Đang mở", start: -60_000, end: 3_600_000 },
        { title: "Bài đã nộp", status: "SUBMITTED", label: "Đã nộp", start: -60_000, end: 3_600_000 },
        { title: "Bài đã chấm", status: "GRADED", label: "Đã chấm", start: -60_000, end: 3_600_000 },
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
      const results = new Map<string, string>();
      for (const row of assigned.filter(({ status }) => status === "SUBMITTED" || status === "GRADED")) {
        const attemptId = await submitWriting(student.context, origin, row.id);
        results.set(row.id, attemptId);
        if (row.status === "GRADED") {
          await mutate(teacher.context, origin, `/attempts/${attemptId}/writing-grade/publish`, { scores: rubric(6.5) }, 200);
        }
      }
      await student.page.getByRole("navigation", { name: "Điều hướng chính" })
        .getByRole("link", { name: "Bài được giao" }).click();
      const card = (title: string) => student.page.getByRole("row", { name: title, exact: true });
      for (const entry of assigned) {
        await expect(card(entry.title).getByText(entry.label, { exact: true })).toBeVisible();
        if (entry.status === "SUBMITTED" || entry.status === "GRADED") {
          await expect(card(entry.title).getByRole("link", { name: "Xem kết quả" }))
            .toHaveAttribute("href", `/student/attempts/${results.get(entry.id)}/result`);
          await expect(card(entry.title).getByRole("button", { name: "Bắt đầu", exact: true })).toHaveCount(0);
        } else {
          const start = card(entry.title).getByRole("button", { name: "Bắt đầu", exact: true });
          if (entry.status === "OPEN") await expect(start).toBeEnabled();
          else await expect(start).toBeDisabled();
        }
      }
      const overdue = assigned.find(row => row.status === "OVERDUE")!;
      const closed = await student.context.request.post(`/api/v1/assignments/${overdue.id}/attempts`, {
        headers: { Origin: origin }, data: { operationKey: randomUUID() },
      });
      expect(closed.status()).toBe(409);
      expect((await closed.json()).error.code).toBe("ASSIGNMENT_NOT_OPEN");
      const filter = student.page.getByRole("group", { name: "Lọc theo trạng thái" });
      await filter.getByRole("button", { name: "Đang mở", exact: true }).click();
      await expect(card("Bài quá hạn")).toHaveCount(0);
      await card("Bài đang mở").getByRole("button", { name: "Bắt đầu", exact: true }).click();
      await expect(student.page.getByRole("heading", { name: "Bài đang mở", exact: true })).toBeVisible();
      await expect(student.page.getByRole("button", { name: "Bắt đầu làm bài", exact: true })).toBeEnabled();
    } finally {
      await teacher.context.close();
      await student.context.close();
    }
  });
});
