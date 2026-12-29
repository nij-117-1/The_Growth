import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/tools/tasks", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e347");
  });

  test("the old link redirects to /tasks and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/tasks");
    await expect(page).toHaveURL(/\/tasks(\?|$|\/?$)/, { timeout: 20_000 });
    await expect(page).not.toHaveURL(/\/tools\/tasks/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the redirected page shows the task sidebar and the quick-add box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/tasks");
    await expect(page).toHaveURL(/\/tasks/, { timeout: 20_000 });
    const nav = page.getByRole("navigation", { name: "Task lists and tools" });
    await expect(nav.getByRole("link", { name: "Inbox", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Today", exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "New task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a task added after the redirect appears in the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/tasks");
    await expect(page).toHaveURL(/\/tasks/, { timeout: 20_000 });
    const title = "E2E fake task redirect check";
    await page.getByRole("textbox", { name: "New task" }).fill(title);
    await page
      .locator("form", { has: page.getByRole("textbox", { name: "New task" }) })
      .getByRole("button", { name: "Add task" })
      .click();
    await expect(page.getByText(title, { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
