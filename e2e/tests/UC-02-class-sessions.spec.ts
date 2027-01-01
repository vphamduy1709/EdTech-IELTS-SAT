import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { actor, createClass, join } from "../fixtures/classroom";

test.setTimeout(60_000);

test.describe("[UC-02][US-CLS-05][US-CLS-06][FR-CLS-05][FR-CLS-06] quản lý lớp và buổi học", () => {
  test("[TC-007][TC-109][TC-110][AC2-US-CLS-05][AC1-US-CLS-06] validate session, show schedule of all enrolled classes and open meeting link", async ({ browser, baseURL }, testInfo) => {
    const teacher = await actor(browser, baseURL!, "TEACHER");
    const student = await actor(browser, baseURL!, "STUDENT");
    try {
      const suffix = randomUUID().slice(0, 8);
      const day = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
      const nameA = `Reading ${suffix}`;
      const nameB = `Writing ${suffix}`;
      for (const [name, start, end, url] of [
        [nameA, "18:00", "19:00", "https://meet.google.com/abc-defg-hij"],
        [nameB, "20:00", "21:00", "https://zoom.us/j/123456789"],
      ]) {
        const code = await createClass(teacher.page, name);
        await join(student.page, code, name);
        await teacher.page.getByRole("button", { name: "Buổi học", exact: true }).click();
        await teacher.page.getByRole("button", { name: "Thêm buổi học", exact: true }).click();
        await teacher.page.getByLabel("Bắt đầu", { exact: true }).fill(`${day}T${start}`);
        await teacher.page.getByLabel("Kết thúc", { exact: true }).fill(`${day}T${start}`);
        await teacher.page.getByLabel("Link phòng học", { exact: true }).fill(url);
        await teacher.page.getByRole("button", { name: "Tạo buổi học", exact: true }).click();
        await expect(teacher.page.getByText("Giờ kết thúc phải sau giờ bắt đầu.", { exact: true })).toBeVisible();
        await teacher.page.getByLabel("Kết thúc", { exact: true }).fill(`${day}T${end}`);
        await teacher.page.getByRole("button", { name: "Tạo buổi học", exact: true }).click();
        await expect(teacher.page.getByText("Đã tạo buổi học. Học sinh trong lớp có thể xem lịch.", { exact: true })).toBeVisible();
        // US-CLS-05 AC1: buổi học hiện trong lịch của lớp (API-06).
        await expect(teacher.page.getByRole("region", { name: "Lịch buổi học của lớp" }).getByRole("link", { name: new RegExp(`^Vào phòng học ${name} lúc `) })).toHaveAttribute("href", url);
      }
      await student.page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Lịch học", exact: true }).click();
      const schedule = student.page.getByRole("region", { name: "Buổi học sắp tới" });
      const reading = schedule.getByRole("link", { name: new RegExp(`^Vào phòng học ${nameA} lúc `) });
      const writing = schedule.getByRole("link", { name: new RegExp(`^Vào phòng học ${nameB} lúc `) });
      await expect(reading).toBeVisible(); await expect(writing).toBeVisible();
      const items = student.page.getByRole("region", { name: "Buổi học sắp tới" }).getByRole("listitem");
      await expect(items.nth(0)).toContainText(nameA);
      await expect(items.nth(1)).toContainText(nameB);
      await expect(reading).toHaveAttribute("target", "_blank");
      await expect(reading).toHaveAttribute("rel", "noopener noreferrer");
      await expect(writing).toHaveAttribute("href", "https://zoom.us/j/123456789");
      await teacher.page.screenshot({ path: testInfo.outputPath("teacher-class.png"), fullPage: true });
      await student.page.screenshot({ path: testInfo.outputPath("student-classes.png"), fullPage: true });
      // Chặn website bên ngoài, chỉ kiểm tra click mở đúng URL; API ứng dụng vẫn chạy thật.
      await student.context.route("https://meet.google.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<title>Meeting link test</title>" }));
      const opened = student.context.waitForEvent("page");
      await reading.click();
      const popup = await opened;
      await expect(popup).toHaveURL("https://meet.google.com/abc-defg-hij");
      await popup.close();
    } finally { await teacher.context.close(); await student.context.close(); }
  });
});
