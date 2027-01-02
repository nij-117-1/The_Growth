import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/setup/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa155");
  });

  test("a non-admin can make their own agent, with no choice of audience and no tools", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/new");
    await expect(page.getByRole("heading", { name: "New agent", exact: true })).toBeVisible();
    await expect(page.getByRole("group", { name: "Who can use it" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Agent settings" }).getByRole("button", { name: /^Tools/ })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a template link in the URL still gives a non-admin only their own agent", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/new?template=Support%20assistant");
    await expect(page.getByRole("heading", { name: "New agent", exact: true })).toBeVisible();
    await expect(page.getByRole("group", { name: "Who can use it" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
