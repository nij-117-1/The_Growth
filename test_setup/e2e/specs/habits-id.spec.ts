import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /habits/[id] is an old link. It redirects to /tasks/daily-schedule/[id], which shows one task.
// Tasks are created through the Daily Schedule Manage tab with fake names. No AI-backed control is used.

/** Creates a yes/no task through the Manage tab and returns its detail URL path. Adds a unique suffix so runs never collide. */
async function createTask(page: Page, baseName: string): Promise<string> {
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
  return href as string;
}

test.describe("/habits/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e163");
  });

  test("an old habit link redirects to the Daily Schedule task page", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Redirect Walk");
    const id = taskPath.split("/").pop() as string;
    await page.goto(`/habits/${id}`);
    await expect(page).toHaveURL(new RegExp(`/tasks/daily-schedule/${id}$`));
    await expect(page.getByRole("heading", { name: /^E2E Redirect Walk \w+$/, level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/habits/e2e-no-such-task");
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task page shows its stats, history chart and year heatmap", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Stats Stretch");
    await page.goto(taskPath);
    await expect(page.getByRole("heading", { name: /^E2E Stats Stretch \w+$/, level: 1 })).toBeVisible();
    await expect(page.getByText("Current streak", { exact: true })).toBeVisible();
    await expect(page.getByText("Longest streak", { exact: true })).toBeVisible();
    await expect(page.getByText("30-day rate", { exact: true })).toBeVisible();
    await expect(page.getByText("90-day rate", { exact: true })).toBeVisible();
    await expect(page.getByText("Total ticks", { exact: true })).toBeVisible();
    await expect(page.getByText("Last 60 days", { exact: true })).toBeVisible();
    await expect(page.getByText("Year at a glance", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("ticking today's task updates the streak and total", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Tick Water");
    await page.goto(taskPath);
    const toggle = page.getByRole("button", { name: /^E2E Tick Water \w+, .*tap to mark done$/ });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.getByRole("button", { name: /^E2E Tick Water \w+, .*done, tap to undo$/ })).toBeVisible();
    await expect(page.getByText("Current streak", { exact: true }).locator("xpath=..")).toContainText("1 day");
    await expect(page.getByText("Total ticks", { exact: true }).locator("xpath=..")).toContainText("1");
    await expectHealthy(page, problems);
  });

  test("the Daily Schedule link goes back to the list", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Back Link");
    await page.goto(taskPath);
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Daily Schedule" }).click();
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/?$/);
    await expect(page.getByRole("heading", { name: "Daily Schedule", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
