import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Clicks a tab until it is selected. A click before the page hydrates does nothing, so retry. */
async function openTab(page: Page, name: string): Promise<void> {
  const tab = page.getByRole("tab", { name, exact: true });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
}

/** Creates a yes/no task with a fake name through the Daily Schedule Manage tab and returns its detail path. */
async function createTask(page: Page, baseName: string): Promise<string> {
  const name = `${baseName} ${Date.now().toString(36)}`;
  await page.goto("/tasks/daily-schedule");
  await openTab(page, "Manage");
  await page.getByRole("button", { name: "Add a task" }).click();
  await page.getByLabel("Task name").fill(name);
  await page.getByRole("form", { name: "New task" }).getByRole("button", { name: "Add task" }).click();
  // Wait for the server to confirm the save, then reload until the task shows on the server-rendered list.
  await expect(page.getByRole("status").filter({ hasText: "Saving…" })).toHaveCount(0, { timeout: 30_000 });
  const link = page.getByRole("link", { name, exact: true });
  await expect(async () => {
    await page.goto("/tasks/daily-schedule");
    await openTab(page, "Manage");
    await expect(link).toBeVisible({ timeout: 10_000 });
  }).toPass({ timeout: 60_000 });
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/tasks\/daily-schedule\/.+/);
  return href as string;
}

test.describe("/tasks/daily-schedule/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e298");
  });

  test("an unknown task id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule/e2e-no-such-task-298");
    await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task page loads with its heading, stats, history chart and heatmap", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Detail Read");
    await page.goto(taskPath);
    await expect(page.getByRole("heading", { name: /^E2E Detail Read \w+$/, level: 1 })).toBeVisible();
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

  test("ticking today's task updates the streak and total", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Detail Tick");
    await page.goto(taskPath);
    const toggle = page.getByRole("button", { name: /^E2E Detail Tick \w+, .*tap to mark done$/ });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.getByRole("button", { name: /^E2E Detail Tick \w+, .*done, tap to undo$/ })).toBeVisible();
    await expect(page.getByText("Current streak", { exact: true }).locator("xpath=..")).toContainText("1 day");
    await expect(page.getByText("Total ticks", { exact: true }).locator("xpath=..")).toContainText("1");
    await expectHealthy(page, problems);
  });

  test("the Daily Schedule back link returns to the list", async ({ page }) => {
    const problems = watchPage(page);
    const taskPath = await createTask(page, "E2E Detail Back");
    await page.goto(taskPath);
    await page.getByRole("link", { name: "Daily Schedule" }).first().click();
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/?$/);
    await expect(page.getByRole("heading", { name: "Daily Schedule", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
