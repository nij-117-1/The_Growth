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

  test("says billing is not connected and shows the seat count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page.getByText("Not connected", { exact: true })).toBeVisible();
    await expect(page.getByText("Seats in use", { exact: true })).toBeVisible();
    await expect(page.getByText("When billing is connected")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open System Settings" })).toHaveAttribute("href", "/admin/settings");
    await expectHealthy(page, problems);
  });

  test("a seat line with accounts waiting links to the pending queue", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    const review = page.getByRole("link", { name: /^Review \d+ accounts? waiting$/ });
    // The count depends on the QA data, so only check the link when one is shown.
    if (await review.count()) {
      await expect(review.first()).toHaveAttribute("href", "/admin/users?status=pending");
    }
    await expectHealthy(page, problems);
  });

  test("sets the browser tab title", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page).toHaveTitle(/Billing & Subscription/);
    await expectHealthy(page, problems);
  });
});
