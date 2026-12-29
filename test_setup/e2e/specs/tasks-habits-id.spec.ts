import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tasks/habits/[id] is an old link. It redirects to /tasks/daily-schedule/[id], which shows one task.
// Tasks are created through the Daily Schedule Manage tab with fake names. No AI-backed control is used.

/** Creates a yes/no task through the Manage tab and returns its name and detail path. */
async function createTask(page: Page, baseName: string): Promise<{ name: string; id: string }> {
  const name = `${baseName} ${Date.now().toString(36)}`;
  await page.goto("/tasks/daily-schedule");
  await page.getByRole("tab", { name: "Manage" }).click();
  await page.getByRole("button", { name: "Add a task" }).click();
  await page.getByLabel("Task name").fill(name);
  await page.getByRole("form", { name: "New task" }).getByRole("button", { name: "Add task" }).click();
  // Saving is not awaited by the page, so reload until the task is stored on the server.
  const link = page.getByRole("link", { name, exact: true });
  await expect(async () => {
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage" }).click();
    await expect(link).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/tasks\/daily-schedule\/.+/);
  return { name, id: (href as string).split("/").pop() as string };
}

test.describe("/tasks/habits/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e300");
  });

  test("an old task link redirects to the Daily Schedule task page", async ({ page }) => {
    const problems = watchPage(page);
    const task = await createTask(page, "E2E Old Link");
    await page.goto(`/tasks/habits/${task.id}`);
    await expect(page).toHaveURL(new RegExp(`/tasks/daily-schedule/${task.id}$`));
    await expect(page.getByRole("heading", { name: new RegExp(`^${task.name}$`), level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown id on the old link shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/habits/e2e-no-such-task-300");
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/e2e-no-such-task-300$/);
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the redirected task page shows its stats, history chart and heatmap", async ({ page }) => {
    const problems = watchPage(page);
    const task = await createTask(page, "E2E Old Stats");
    await page.goto(`/tasks/habits/${task.id}`);
    await expect(page.getByRole("heading", { name: new RegExp(`^${task.name}$`), level: 1 })).toBeVisible();
    await expect(page.getByText("Yes / no", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Current streak", { exact: true })).toBeVisible();
    await expect(page.getByText("Longest streak", { exact: true })).toBeVisible();
    await expect(page.getByText("30-day rate", { exact: true })).toBeVisible();
    await expect(page.getByText("90-day rate", { exact: true })).toBeVisible();
    await expect(page.getByText("Total ticks", { exact: true })).toBeVisible();
    await expect(page.getByText("Last 60 days", { exact: true })).toBeVisible();
    await expect(page.getByText("Year at a glance", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("ticking today's task on the redirected page updates the total", async ({ page }) => {
    const problems = watchPage(page);
    const task = await createTask(page, "E2E Old Tick");
    await page.goto(`/tasks/habits/${task.id}`);
    const toggle = page.getByRole("button", { name: new RegExp(`^${task.name}, .*tap to mark done$`) });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.getByRole("button", { name: new RegExp(`^${task.name}, .*done, tap to undo$`) })).toBeVisible();
    await expect(page.getByText("Total ticks", { exact: true }).locator("xpath=..")).toContainText("1");
    await expectHealthy(page, problems);
  });

  test("the Daily Schedule back link on the redirected page returns to the list", async ({ page }) => {
    const problems = watchPage(page);
    const task = await createTask(page, "E2E Old Back");
    await page.goto(`/tasks/habits/${task.id}`);
    await page.getByRole("link", { name: "Daily Schedule" }).first().click();
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/?$/);
    await expect(page.getByRole("heading", { name: "Daily Schedule", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
