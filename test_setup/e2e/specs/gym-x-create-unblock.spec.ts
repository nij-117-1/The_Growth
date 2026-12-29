import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "New AI task", "Get AI feedback" and "Ask" calls a model, so they are checked for state but never clicked.
const FIRST_TASK = "What are you stuck on? Then write the worst possible first version of it, on purpose.";
const SECOND_TASK = "Name one part of your project so small you could do it in two minutes.";
const ATTEMPT = "Sketch a teapot with my left hand for two minutes.";

/** Deletes every saved attempt for this fake account (two taps each), so the first-run state is repeatable. */
async function clearPastAttempts(page: import("@playwright/test").Page): Promise<void> {
  // The saved list loads after the page: wait for it, or the empty placeholder shows before the entries arrive.
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  for (let guard = 0; guard < 20; guard++) {
    const summaries = past.locator("summary");
    if ((await summaries.count()) === 0) return;
    await summaries.first().click();
    await past.getByRole("button", { name: "Delete" }).first().click();
    await past.getByRole("button", { name: /Tap again to delete/ }).first().click();
    await expect(past.locator("summary").first().or(past.getByText("Nothing saved yet."))).toBeVisible();
  }
}

test.describe("/gym/x/create-unblock", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e110");
  });

  test("the page loads and shows its heading and setup controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-unblock");
    await expect(page.getByRole("heading", { name: "Creative Unblock", level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Create" })).toBeVisible();
    await expect(page.getByText("Stuck? Find one tiny first step. About 3 minutes.")).toBeVisible();
    await expect(page.getByLabel("Your field", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/What feels stuck/)).toBeVisible();
    await expect(page.getByLabel("Your attempt", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expect(page.getByRole("button", { name: "Another task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("an empty history shows the first-run hint, and both save buttons are disabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-unblock");
    await clearPastAttempts(page);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task locally, with no AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-unblock");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(SECOND_TASK);
    await expectHealthy(page, problems);
  });

  test("Save only keeps an attempt without AI, shows it in past attempts, then deletes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-unblock");
    await page.getByLabel("Your attempt", { exact: true }).fill(ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const past = page.getByRole("complementary", { name: "Past attempts" });
    const saved = past.locator("summary", { hasText: ATTEMPT.slice(0, 30) });
    await expect(saved).toBeVisible();
    await saved.click();
    await expect(past.getByText(ATTEMPT, { exact: true })).toBeVisible();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
