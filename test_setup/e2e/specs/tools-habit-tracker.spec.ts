import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. /tools/habit-tracker redirects to /tasks/daily-schedule, so these tests follow that redirect.
const TASK = "E2E habit tracker tools 341";

test.describe("/tools/habit-tracker", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e341");
  });

  test("the old route redirects to Daily Schedule and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/habit-tracker");
    await expect(page).toHaveURL(/\/tasks\/daily-schedule\/?$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1, name: "Daily Schedule" })).toBeVisible();
    await expect(page.getByText("Your recurring tasks in time order.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Today, Dashboard and Manage tabs open and show their content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/habit-tracker");
    await expect(page.getByRole("heading", { level: 1, name: "Daily Schedule" })).toBeVisible();

    await page.getByRole("tab", { name: "Today", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Today", exact: true })).toHaveAttribute("aria-selected", "true");
    // First run shows the welcome card; once tasks exist, the list and the Add a task button show instead.
    const welcome = page.getByRole("heading", { level: 2, name: "Plan your day once, repeat it" });
    const addButton = page.getByRole("button", { name: /Add a task|Limit of 50 tasks reached/ }).first();
    await expect(welcome.or(addButton)).toBeVisible();

    await page.getByRole("tab", { name: "Dashboard", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Dashboard", exact: true })).toHaveAttribute("aria-selected", "true");
    const dashboardEmpty = page.getByText("No active tasks yet. Add one on the Today tab", { exact: false });
    const perTask = page.getByRole("heading", { level: 2, name: "Per task" });
    await expect(dashboardEmpty.or(perTask).first()).toBeVisible();

    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Manage", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Active" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task name is required when adding a task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/habit-tracker");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await page.getByRole("button", { name: /Add a task/ }).first().click();
    const form = page.getByRole("form", { name: "New task" });
    await expect(form).toBeVisible();
    await form.getByRole("button", { name: "Add task" }).click();
    await expect(form.getByRole("alert")).toHaveText("Give the task a name.");
    await form.getByRole("button", { name: "Cancel" }).click();
    await expectHealthy(page, problems);
  });

  test("a new task added on Manage shows under Active", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/habit-tracker");
    await page.getByRole("tab", { name: "Manage", exact: true }).click();
    await page.getByRole("button", { name: /Add a task/ }).first().click();
    const form = page.getByRole("form", { name: "New task" });
    await form.getByLabel("Task name").fill(TASK);
    await form.getByRole("button", { name: "Add task" }).click();
    await expect(form).toHaveCount(0);

    const activeLink = page.getByRole("link", { name: TASK, exact: true });
    await expect(activeLink.first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
