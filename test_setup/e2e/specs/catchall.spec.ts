import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/[...catchAll]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e002");
  });

  test("an unknown address shows the page-not-found state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/no-such-page-e2e");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(
      page.getByText("The page you are looking for does not exist or has been moved."),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the not-found page keeps the app navigation", async ({ page }) => {
    await page.goto("/no-such-page-e2e");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse tools" })).toBeVisible();
  });

  test("Go to Dashboard leaves the unknown address", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/no-such-page-e2e");
    await page.getByRole("link", { name: "Go to Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("Browse tools opens the tools library", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/no-such-page-e2e");
    await page.getByRole("link", { name: "Browse tools" }).click();
    await expect(page).toHaveURL(/\/learn/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
