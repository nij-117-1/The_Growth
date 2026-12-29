import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/setup/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e022");
  });

  test("a non-admin is sent to the dashboard with the admin notice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/new");
    await expect(page).toHaveURL(/\/dashboard\?denied=admin/, { timeout: 20_000 });
    await expect(page.getByText("That page is for admins. Ask one if you need access.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the agent editor is not shown to a non-admin", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/new");
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "New agent", exact: true })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Agent settings" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a template link in the URL does not open the editor for a non-admin", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/new?template=Support%20assistant");
    await expect(page).toHaveURL(/\/dashboard\?denied=admin/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "New agent", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
