import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/tasks", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e295");
  });

  test("the page loads, shows the task views and the tools", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Task lists and tools" });
    for (const label of ["Inbox", "Today", "Upcoming", "Completed", "Promise Land", "Reminders", "Counter & Countdown", "Daily Schedule"]) {
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("switching views from the sidebar changes the heading and the description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks");
    const nav = page.getByRole("navigation", { name: "Task lists and tools" });
    await nav.getByRole("link", { name: "Today", exact: true }).click();
    await expect(page).toHaveURL(/view=today/);
    await expect(page.getByRole("heading", { level: 1, name: "Today" })).toBeVisible();
    await expect(page.getByText("Your plan for the day. Finish these and you are done.")).toBeVisible();

    await nav.getByRole("link", { name: "Completed", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Completed" })).toBeVisible();
    await expect(page.getByText("Proof of progress: what you finished, newest first.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a task typed in the quick-add box appears in the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks?view=inbox");
    const title = "E2E fake task water the plant";
    await page.getByRole("textbox", { name: "New task" }).fill(title);
    await page.locator("form", { has: page.getByRole("textbox", { name: "New task" }) }).getByRole("button", { name: "Add task" }).click();
    await expect(page.getByText(title, { exact: false }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the quick-add syntax hint is visible before the field is focused", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks?view=inbox");
    await expect(page.getByText("Dates, p1 to p4, #project and @label are read for you.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "New task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("search narrows the list and shows the no-match message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks?view=inbox");
    const search = page.getByPlaceholder("Search");
    await search.fill("zzz-no-such-fake-task");
    await expect(page.getByText('No tasks match “zzz-no-such-fake-task”.')).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByText('No tasks match “zzz-no-such-fake-task”.')).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the manage screen opens from the sidebar and a new project can be added", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks");
    await page.getByRole("link", { name: "Manage projects & labels" }).click();
    await expect(page).toHaveURL(/manage=1/);
    await expect(page.getByRole("heading", { level: 1, name: "Projects and labels" })).toBeVisible();

    await page.goto("/tasks");
    await page.getByRole("button", { name: "New project" }).click();
    await page.getByRole("textbox", { name: "New project name" }).fill("E2E Fake Project");
    await page.getByRole("button", { name: "Add project" }).click();
    await expect(page.getByRole("navigation", { name: "Task lists and tools" }).getByText("E2E Fake Project")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
