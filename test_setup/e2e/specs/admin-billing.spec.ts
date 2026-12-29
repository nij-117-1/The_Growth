import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/admin/billing", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e004a");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page.getByRole("heading", { name: "Billing & Subscription" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the empty state when billing is not connected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page.getByText("Billing is not set up yet.")).toBeVisible();
    await expect(
      page.getByText("Plans, subscriptions, and invoices will appear here once billing is connected.")
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("sets the browser tab title", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page).toHaveTitle(/Billing & Subscription/);
    await expectHealthy(page, problems);
  });
});
