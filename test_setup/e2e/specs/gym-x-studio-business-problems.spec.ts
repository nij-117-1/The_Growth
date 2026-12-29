import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/studio-business-problems", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e133");
  });

  test("the page loads and shows its heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-problems");
    await expect(page.getByRole("heading", { name: "Problem finder", level: 1 })).toBeVisible();
    await expect(page.getByText("Spot a problem worth solving. About 10 minutes.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Business and innovation" })).toHaveAttribute("href", "/create/studio/business");
    await expectHealthy(page, problems);
  });

  test("shows the first task and Another task swaps it for the next starter", async ({ page }) => {
    await page.goto("/gym/x/studio-business-problems");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task.getByText("Find a problem in your morning routine.")).toBeVisible();
    await task.getByRole("button", { name: "Another task", exact: true }).click();
    await expect(task.getByText("Find something a shop worker does by hand again and again.")).toBeVisible();
    await expect(task.getByText("Find a problem in your morning routine.")).toHaveCount(0);
  });

  test("empty state: both save buttons are disabled until there is text", async ({ page }) => {
    // The seeded account keeps saved attempts between runs, so the "Nothing saved yet" line is not asserted here.
    await page.goto("/gym/x/studio-business-problems");
    await expect(page.getByLabel("Your attempt", { exact: true })).toHaveAttribute("placeholder", "Who has the problem, when, and what do they do now?");
    await expect(page.getByRole("button", { name: "Save only", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeDisabled();
  });

  test("saves a fake attempt with Save only and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    const attempt = `E2E fake problem: parents wait 20 minutes at the school gate ${Date.now()}`;
    await page.goto("/gym/x/studio-business-problems");
    await page.getByLabel("Your attempt", { exact: true }).fill(attempt);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

    const history = page.getByRole("complementary", { name: "Past attempts" });
    const row = history.locator("details").filter({ hasText: attempt });
    await row.locator("summary").click();
    await expect(row.getByText(attempt, { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("deletes a saved attempt after a second tap to confirm", async ({ page }) => {
    const problems = watchPage(page);
    const attempt = `E2E fake problem: shop queue has no place to sit ${Date.now()}`;
    await page.goto("/gym/x/studio-business-problems");
    await page.getByLabel("Your attempt", { exact: true }).fill(attempt);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

    const history = page.getByRole("complementary", { name: "Past attempts" });
    const row = history.locator("details").filter({ hasText: attempt });
    await row.locator("summary").click();
    await row.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(row.getByRole("button", { name: /^Tap again to delete/ })).toBeVisible();
    await row.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(history.locator("details").filter({ hasText: attempt })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are visible and enabled once there is text, but not exercised", async ({ page }) => {
    await page.goto("/gym/x/studio-business-problems");
    await page.getByLabel("Your attempt", { exact: true }).fill("E2E fake problem: sketch of a waiting room");
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task", exact: true })).toBeEnabled();
  });
});
