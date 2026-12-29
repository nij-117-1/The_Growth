import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/reminders is an old link. The page redirects to /tasks/reminders, where the real screen lives.
// These tests check the redirect and that the old link shows the same screen. They do not save data.
// No test calls a model.

test.describe("/tools/reminders", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e345");
  });

  test("the old link redirects to /tasks/reminders and shows the Reminders heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/reminders");
    await expect(page).toHaveURL(/\/tasks\/reminders$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Reminders", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the alert status box and the example starters", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/reminders");
    await expect(page).toHaveURL(/\/tasks\/reminders$/, { timeout: 20_000 });
    await expect(page.getByRole("region", { name: "How alerts reach you" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Drink water, every 2 hours" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Review the day, daily at 20:00" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first run: the empty state is shown when no reminders are saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/reminders");
    await expect(page).toHaveURL(/\/tasks\/reminders$/, { timeout: 20_000 });
    await expect(page.getByText("No reminders yet. Start from an example, or make your own.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example starter opens the New reminder dialog with its name filled in, then cancels", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/reminders");
    await expect(page).toHaveURL(/\/tasks\/reminders$/, { timeout: 20_000 });
    // Fails on the current build: the first starter sits under the left sidebar, so it cannot be clicked.
    const sidebar = await page.locator('[data-slot="sidebar"]').first().boundingBox();
    const starter = await page.getByRole("button", { name: "Drink water, every 2 hours" }).boundingBox();
    expect(sidebar, "sidebar has a box").not.toBeNull();
    expect(starter, "first starter has a box").not.toBeNull();
    expect(starter!.x, "first starter is under the sidebar").toBeGreaterThanOrEqual(sidebar!.x + sidebar!.width);
    await page.getByRole("button", { name: "Drink water, every 2 hours" }).click();
    const dialog = page.getByRole("dialog", { name: "New reminder" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("What to remember")).toHaveValue("Drink water");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });
});
