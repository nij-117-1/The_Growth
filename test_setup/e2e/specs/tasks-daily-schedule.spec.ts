import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. A fixed name, so a retried worker cannot leave a differently named copy behind.
const TASK = "E2E fake task stretch";

/** Removes every task whose name starts with `prefix`, using the app's own Delete control. */
async function deleteTasks(page: Page, prefix: string): Promise<void> {
  await page.goto("/tasks/daily-schedule");
  await page.getByRole("tab", { name: "Manage", exact: true }).click();
  const deleteButtons = page.getByRole("button", { name: new RegExp(`^Delete ${prefix}`) });
  while ((await deleteButtons.count()) > 0) {
    const before = await deleteButtons.count();
    await deleteButtons.first().click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(deleteButtons).toHaveCount(before - 1);
  }
}

test.describe("/tasks/daily-schedule", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e297");
  });

  test("the page loads and shows its heading and the three tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await expect(page.getByRole("heading", { level: 1, name: "Daily Schedule" })).toBeVisible();
    await expect(page.getByText("Your recurring tasks in time order.", { exact: false })).toBeVisible();
    for (const label of ["Today", "Dashboard", "Manage"]) {
      await expect(page.getByRole("tab", { name: label, exact: true })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the Dashboard and Manage tabs open and show their content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");

    await page.getByRole("tab", { name: "Dashboard", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Dashboard", exact: true })).toHaveAttribute("aria-selected", "true");
    const dashboardEmpty = page.getByText("No active tasks yet. Add one on the Today tab", { exact: false });
    const perTask = page.getByRole("heading", { level: 2, name: "Per task" });
    await expect(dashboardEmpty.or(perTask).first()).toBeVisible();

    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Manage", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Active" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Add a task|Limit of 50 tasks reached/ })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new task can be added on Manage and appears under Active", async ({ page }) => {
    // Clear leftovers from earlier runs (including any with a timestamp suffix) so the name is unique.
    await deleteTasks(page, "E2E fake task stretch");
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();

    await page.getByRole("button", { name: /Add a task/ }).first().click();
    const form = page.getByRole("form", { name: "New task" });
    await expect(form).toBeVisible();
    await form.getByLabel("Task name").fill(TASK);
    await form.getByRole("button", { name: "Add task" }).click();

    await expect(form).toHaveCount(0);
    const active = page.getByRole("list").filter({ has: page.getByRole("link", { name: TASK, exact: true }) });
    await expect(active.first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the new task shows on Today and can be ticked off", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Today", exact: true }).click();

    const row = page.getByRole("button", { name: new RegExp(`^${TASK}`) });
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByRole("button", { name: new RegExp(`^${TASK}.*done, tap to undo`) })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task name is required when adding a task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await page.getByRole("button", { name: /Add a task/ }).first().click();
    const form = page.getByRole("form", { name: "New task" });
    await form.getByRole("button", { name: "Add task" }).click();
    await expect(form.getByRole("alert")).toHaveText("Give the task a name.");
    await form.getByRole("button", { name: "Cancel" }).click();
    await expectHealthy(page, problems);
  });

  test("the task detail page opens from Manage and links back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await page.getByRole("link", { name: TASK, exact: true }).click();

    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1, name: TASK })).toBeVisible();
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Daily Schedule", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Daily Schedule" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the test task can be deleted from Manage", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await page.getByRole("button", { name: `Delete ${TASK}` }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("heading", { name: `Delete ${TASK}?` })).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("link", { name: TASK, exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});

// Not exercised: the Voice input microphone buttons in the task name, unit and note fields (speech input).
// Not exercised: the "Missed a couple of times" pause button, which changes the seeded data of a real task.
