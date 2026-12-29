import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test("a fake account can sign in and reach the dashboard", async ({ page }) => {
  const problems = watchPage(page);
  await signIn(page, "e2e001");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard/);
  await expectHealthy(page, problems);
});
