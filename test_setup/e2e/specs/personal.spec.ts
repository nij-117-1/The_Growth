import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e239");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal");
    await expect(page.getByRole("heading", { level: 1, name: "Personal" })).toBeVisible();
    await expect(page.getByText("Your feelings, body, food, tasks, notes and money")).toBeVisible();
    await expect(page.locator('p[role="status"]')).toHaveText(/^\d+ apps?$/);
    await expectHealthy(page, problems);
  });

  test("shows the four app groups with their tiles", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal");
    for (const group of ["Start here", "Practise", "Check", "Tools"]) {
      await expect(page.getByRole("heading", { level: 2, name: group, exact: true })).toBeVisible();
    }
    const startHere = page.getByRole("region", { name: "Start here" });
    await expect(startHere.getByRole("link", { name: /^Feel\b/ })).toHaveAttribute("href", "/personal/feel");
    await expect(startHere.getByRole("link", { name: /^Notes\b/ })).toHaveAttribute("href", "/personal/notes");
    await expect(startHere.getByRole("link", { name: /^Tasks\b/ })).toHaveAttribute("href", "/tasks");
    await expectHealthy(page, problems);
  });

  test("clicking a tile opens that app", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal");
    await page.getByRole("region", { name: "Start here" }).getByRole("link", { name: /^Notes\b/ }).click();
    await expect(page).toHaveURL(/\/personal\/notes/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Back to Overview returns to the dashboard overview", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal");
    await page.getByRole("link", { name: "Back to Overview" }).click();
    await expect(page).toHaveURL(/\/dashboard\?view=overview/);
    await expect(page.getByRole("heading", { name: "What do you want to do?" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
