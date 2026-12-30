import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Account e2e060 has no master subject. Without one, the page shows only the setup prompt:
// the task form, the AI "Show me today's choices" button and the history panel are not rendered.
// No test here clicks an AI-backed control.

test.describe("/create/daily-task", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e060");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/daily-task");
    await expect(page.getByRole("heading", { name: "Task of the Day", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no master subject, it explains the step", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/daily-task");
    await expect(page.getByText("No master subject yet")).toBeVisible();
    await expect(page.getByText("Choose a master subject first", { exact: false })).toBeVisible();
    await expect(page.getByText("Tasks are saved per subject.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Go to the Learn page button opens Learn", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/daily-task");
    await page.getByRole("link", { name: "Go to the Learn page" }).click();
    await expect(page).toHaveURL(/\/learn/);
    await expectHealthy(page, problems);
  });

  test("without a subject, no task form or history is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/daily-task");
    await expect(page.getByText("Choose a master subject first", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Show me today's choices" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Last 5 tasks" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
