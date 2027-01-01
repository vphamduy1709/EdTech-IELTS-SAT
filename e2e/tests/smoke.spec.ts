import { expect, test } from "@playwright/test";

test("[TECH] home page renders the landing headline on desktop viewport", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Giao đề, thi thử và chấm IELTS ở cùng một nơi" }),
  ).toBeVisible();
});
