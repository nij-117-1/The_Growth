import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/admin-approvals", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e010");
  });

  test("the page loads and shows its heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/admin-approvals");
    await expect(page.getByRole("heading", { name: "Admin Approvals" })).toBeVisible();
    await expect(page.getByText("Review tool calls that agents paused for an administrator", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a non-admin account is told that only administrators can review approvals", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/admin-approvals");
    await expect(page.getByText("Only administrators can review approvals.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a non-admin account sees no approve or reject controls and no queue", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/admin-approvals");
    await expect(page.getByText("Only administrators can review approvals.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Approve / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Reject / })).toHaveCount(0);
    await expect(page.getByText("No approvals waiting")).toHaveCount(0);
    await expect(page.getByText("Arguments the agent sent")).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
