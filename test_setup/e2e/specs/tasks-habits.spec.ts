import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tasks/habits only redirects to /tasks/daily-schedule (habits were renamed). These tests check
// the redirect, the Daily Schedule tabs it lands on, and one realistic add-a-task interaction.
test.describe.configure({ mode: "serial" });

/**
 * Removes every task whose name starts with `prefix` (or every task when empty), using the app's own
 * Delete control and confirmation. Leaves the account with no matching tasks, so re-runs start clean.
 */
async function deleteTasks(page: Page, prefix = ""): Promise<void> {
  await page.goto("/tasks/daily-schedule");
  await page.getByRole("tab", { name: "Manage" }).click();
  const deleteButtons = page.getByRole("button", { name: new RegExp(`^Delete ${prefix}`) });
  while ((await deleteButtons.count()) > 0) {
    const before = await deleteButtons.count();
    await deleteButtons.first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(deleteButtons).toHaveCount(before - 1);
  }
}

test.describe("/tasks/habits", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e299");
  });

  test("the old /tasks/habits link redirects to Daily Schedule and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/habits");
    await expect(page).toHaveURL(/\/tasks\/daily-schedule$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Daily Schedule", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Today" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("the old /tasks/habits/[id] link redirects to the matching Daily Schedule address", async ({ page }) => {
    const problems = watchPage(page);
    const response = await page.goto("/tasks/habits/e2e-sample-task");
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/e2e-sample-task$/, { timeout: 20_000 });
    expect(response?.status() ?? 0).toBeLessThan(500);
    expect(problems.serverErrors, "server errors after redirect").toEqual([]);
    expect(problems.pageErrors, "uncaught page errors").toEqual([]);
  });

  test("first run: Today shows starter tasks and a way to create one", async ({ page }) => {
    // Needs an empty account: clear any tasks left by earlier runs first.
    await deleteTasks(page);
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await expect(page.getByRole("heading", { name: "Plan your day once, repeat it" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Drink water/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create my own task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the Dashboard tab opens and shows its empty state when there are no tasks", async ({ page }) => {
    // Needs an empty account: clear any tasks left by earlier runs first.
    await deleteTasks(page);
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Dashboard" }).click();
    await expect(page.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("No active tasks yet. Add one on the Today tab", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Manage: add a fake task from the form and see it in the list", async ({ page }) => {
    const TASK = "Stretch for ten minutes";
    const problems = watchPage(page);
    try {
      await page.goto("/tasks/daily-schedule");
      await page.getByRole("tab", { name: "Manage" }).click();

      await page.getByRole("button", { name: "Add a task" }).click();
      await page.getByLabel("Task name").fill(TASK);
      await page.getByRole("form", { name: "New task" }).getByRole("button", { name: "Add task" }).click();

      await expect(page.getByText(TASK).first()).toBeVisible();

      await page.getByRole("tab", { name: "Dashboard" }).click();
      await expect(page.getByRole("heading", { name: "Per task" })).toBeVisible();
      await expectHealthy(page, problems);
    } finally {
      // Remove the task this test added, so the account is empty again for the other tests.
      await deleteTasks(page, TASK);
    }
  });
});
