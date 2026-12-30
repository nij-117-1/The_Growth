import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/growth", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa149");
  });

  test("This week shows seven days, each with what was finished that day", async ({ page }) => {
    await page.goto("/growth");
    await expect(page.getByRole("heading", { name: "This week" })).toBeVisible();
    const days = page.getByRole("list", { name: "Finished each day, last 7 days" }).getByRole("listitem");
    await expect(days).toHaveCount(7);
    await expect(page.getByText(/finished on \d of 7 days|Nothing finished yet in the last 7 days/)).toBeVisible();
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/growth");
    await expect(page.getByRole("heading", { name: "My Growth", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the next step and the Today, Last 7 days and Overall groups", async ({ page }) => {
    await page.goto("/growth");
    await expect(page.getByRole("heading", { name: "Your next step" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Last 7 days", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Overall", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Overdue tasks" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Practice \d+ min/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Milestones" })).toBeVisible();
  });

  test("a stat tile opens the page it belongs to", async ({ page }) => {
    await page.goto("/growth");
    await page.getByRole("link", { name: "Overdue tasks" }).click();
    await expect(page).toHaveURL(/\/tasks(\?|$|\/?$)/);
  });

  test("the header buttons open the activity log and the weekly review", async ({ page }) => {
    await page.goto("/growth");
    await page.getByRole("link", { name: "Activity log" }).click();
    await expect(page).toHaveURL(/\/personal\/log/);

    await page.goto("/growth");
    await page.getByRole("link", { name: "Weekly review" }).click();
    await expect(page).toHaveURL(/\/personal\/review/);
  });

  test("the Mind Gym card links to the gym and shows its status", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/growth");
    const gymCard = page.getByRole("link", { name: /Mind Gym:/ });
    await expect(gymCard).toBeVisible();
    await expect(gymCard).toContainText(/nothing in the last 7 days|practised on/);
    await gymCard.click();
    await expect(page).toHaveURL(/\/gym/);
    await expectHealthy(page, problems);
  });
});
