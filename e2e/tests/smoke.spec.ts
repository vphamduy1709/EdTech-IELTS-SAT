import { expect, test } from "@playwright/test";

test("home page renders platform title on desktop viewport", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "IELTS Test Prep Platform" }),
  ).toBeVisible();
});
