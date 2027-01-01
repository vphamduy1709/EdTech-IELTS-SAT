import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { actor, createClass, join } from "../fixtures/classroom";

test.setTimeout(60_000);

test.describe("[UC-03][US-CLS-02][US-CLS-03][FR-CLS-02][FR-CLS-03] tham gia lớp bằng mã", () => {
  test("[TC-006][TC-097][TC-098][TC-101][AC1-US-CLS-03][AC1-US-CLS-02][AC2-US-CLS-03] preview, confirm, regenerate code, join several classes and keep existing membership", async ({ browser, baseURL }) => {
    const teacher = await actor(browser, baseURL!, "TEACHER");
    const student = await actor(browser, baseURL!, "STUDENT");
    try {
      const nameA = `Reading ${randomUUID().slice(0, 8)}`;
      const nameB = `Writing ${randomUUID().slice(0, 8)}`;
      const oldCode = await createClass(teacher.page, nameA);
      await join(student.page, oldCode, nameA);

      teacher.page.once("dialog", (dialog) => dialog.accept());
      await teacher.page.getByRole("button", { name: "Tạo lại mã", exact: true }).click();
      await expect(teacher.page.getByTestId("join-code")).not.toHaveText(oldCode);
      const newCode = (await teacher.page.getByTestId("join-code").innerText()).trim();
      expect(newCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);

      await student.page.getByRole("button", { name: "Tham gia lớp", exact: true }).click();
      await student.page.getByLabel("Mã lớp 6 ký tự").fill(oldCode);
      await student.page.getByRole("button", { name: "Xem trước lớp" }).click();
      await expect(student.page.getByRole("alert")).toContainText("Mã lớp không hợp lệ");
      await expect(student.page.getByRole("region", { name: "Danh sách lớp", includeHidden: true })
        .getByRole("link", { name: nameA, exact: true, includeHidden: true })).toHaveCount(1);

      // UC-03 luồng 2b: mã mới của lớp đã tham gia → báo đã tham gia, không tạo ghi danh thứ hai.
      await student.page.getByLabel("Mã lớp 6 ký tự").fill(newCode);
      await student.page.getByRole("button", { name: "Xem trước lớp" }).click();
      await student.page.getByRole("button", { name: "Xác nhận tham gia" }).click();
      await expect(student.page.getByText("Bạn đã tham gia lớp này.", { exact: true })).toBeVisible();
      await expect(student.page.getByRole("region", { name: "Chi tiết lớp" }).getByRole("heading", { name: nameA, exact: true })).toBeVisible();

      const codeB = await createClass(teacher.page, nameB);
      await join(student.page, codeB, nameB);
      const list = student.page.getByRole("region", { name: "Danh sách lớp" });
      await expect(list.getByRole("link", { name: nameA, exact: true })).toBeVisible();
      await expect(list.getByRole("link", { name: nameB, exact: true })).toBeVisible();
      await student.page.reload();
      await expect(list.getByRole("link", { name: nameA, exact: true })).toBeVisible();
      await expect(list.getByRole("link", { name: nameB, exact: true })).toBeVisible();
    } finally { await teacher.context.close(); await student.context.close(); }
  });
});
