import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/personas", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e040");
  });

  test("the old personas link redirects to the chat workspace", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/personas");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the chat workspace heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/personas");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the first-run prompt for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/personas");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Assistant help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the agent switcher opens from the redirected page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/personas");
    await expect(page).toHaveURL(/\/chat\/agents/, { timeout: 20_000 });
    await page.getByRole("button", { name: /Switch agent/ }).click();
    await expect(page.getByPlaceholder("Search agents")).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
