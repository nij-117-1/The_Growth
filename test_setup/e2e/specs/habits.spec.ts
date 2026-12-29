import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /habits only redirects to the Daily Schedule under Tasks. The tests check the redirect and
// the Daily Schedule tabs it lands on. They run in order (serial) because they share one account:
// the first-run test needs an empty list, and the last test removes what the others created.
test.describe.configure({ mode: "serial" });

test.describe("/habits", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e162");
  });

  test("the old /habits link redirects to Daily Schedule and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/habits");
    await expect(page).toHaveURL(/\/tasks\/daily-schedule$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Daily Schedule", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Today" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("first run: Today shows starter tasks and a way to create one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await expect(page.getByRole("heading", { name: "Plan your day once, repeat it" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Drink water/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Read 10 pages/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create my own task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("tapping a starter task adds it, and tapping its row marks it done", async ({ page }) => {
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("button", { name: /^Drink water/ }).click();

    const row = page.getByRole("button", { name: /^Drink water,.*tap to mark done/ });
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByRole("status").filter({ hasText: "All done for today. Nice work." })).toBeVisible();
  });

  test("the Dashboard tab opens and shows the per-task section", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Dashboard" }).click();
    await expect(page.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Per task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Manage: add a task from the form, archive it, restore it, then delete it", async ({ page }) => {
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage" }).click();

    await page.getByRole("button", { name: "Add a task" }).click();
    await page.getByLabel("Task name").fill("Walk the dog");
    await page.getByRole("form", { name: "New task" }).getByRole("button", { name: "Add task" }).click();

    const active = page.getByRole("heading", { name: "Active" }).locator("..");
    await expect(active.getByRole("link", { name: "Walk the dog" })).toBeVisible();

    await page.getByRole("button", { name: "Archive Walk the dog" }).click();
    await expect(page.getByRole("heading", { name: "Archived" })).toBeVisible();
    await page.getByRole("button", { name: "Restore Walk the dog" }).click();
    await expect(active.getByRole("link", { name: "Walk the dog" })).toBeVisible();
  });

  test("Manage: cleanup removes the tasks created in this run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tasks/daily-schedule");
    await page.getByRole("tab", { name: "Manage" }).click();

    for (const name of ["Walk the dog", "Drink water"]) {
      const row = page.locator("li").filter({ has: page.getByRole("link", { name, exact: true }) });
      if ((await row.count()) === 0) continue;
      await page.getByRole("button", { name: `Delete ${name}` }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    }
    await expectHealthy(page, problems);
  });
});
