import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/test-yourself/scores";
const GOAL = "Finish three practice sets each week";
const FIELD = "Home study";

/**
 * The scoreboard needs a path. If the account has none, make one from the starter template
 * ("Use a starter template (no AI)"). The AI draft button is never clicked.
 */
async function ensurePath(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await expect(page.getByRole("heading", { name: "Scoreboard", exact: true })).toBeVisible({ timeout: 20_000 });
  if (await page.getByRole("link", { name: "Make my path" }).isVisible()) {
    await page.goto("/path/map/new");
    await page.getByLabel("Your goal").fill(GOAL);
    await page.getByLabel("Your field").fill(FIELD);
    await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
    await expect(page).toHaveURL(/\/path\/map/, { timeout: 60_000 });
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Scoreboard", exact: true })).toBeVisible({ timeout: 20_000 });
  }
}

test.describe("/test-yourself/scores", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e308");
  });

  test("the page loads and shows its heading and goal line", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Scoreboard", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/The numbers that matter for: |Track the numbers that matter for your goal\./)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with a path and no measures, it offers starter numbers and the path goal is shown", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    await expect(page.getByText(/The numbers that matter for: \S/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pick your first number to track" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Pieces finished/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Make my own measure" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("'Make my own measure' opens the new measure form and Cancel closes it", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    await page.getByRole("button", { name: "Make my own measure" }).click();
    await expect(page.getByRole("heading", { name: "New measure" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("heading", { name: "New measure" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a starter number is added and a result saved shows as the latest and personal best", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    await page.getByRole("button", { name: /Pieces finished/ }).click();
    await expect(page.getByRole("heading", { name: "Add a result: Pieces finished" })).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("Result (pieces)").fill("4");
    await page.getByRole("button", { name: "Save result", exact: true }).click();
    await expect(page.getByRole("term").filter({ hasText: "Personal best" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("4 pieces").first()).toBeVisible();
    // The measure chip carries its latest value, so every measure's number is visible at a glance.
    await expect(page.getByRole("button", { name: /^Pieces finished/, pressed: true })).toContainText("Latest");
    await expect(page.getByRole("button", { name: "Download all results (CSV)" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("deleting the measure removes it and returns to the starter numbers", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    // Removes the measure added by the test above, so the next run starts from the empty state.
    // Needs that test to run first (the default file order does).
    const deleteButton = page.getByRole("button", { name: /^Delete measure/ });
    await expect(deleteButton).toBeVisible({ timeout: 20_000 });
    await deleteButton.click();
    await page.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.getByRole("heading", { name: "Pick your first number to track" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
