import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/think-argument is the dynamic exercise page (gym/x/[id]) showing the "Argument Checker" exercise.
// This exercise is not private, so the primary button is "Get AI feedback" (calls an AI model) and the outline
// button is "Save only". "Get AI feedback" and "New AI task" are only checked for visibility and state, never clicked.
const ROUTE = "/gym/x/think-argument";
const FAKE_ATTEMPT = "E2E fake argument: the team liked the plan, so the plan must be right. The weak part is the jump from liking to being right.";

test.describe("/gym/x/think-argument", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e160");
  });

  test("the page loads with its title, blurb, task, back link and placeholder", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Argument Checker" })).toBeVisible();
    await expect(page.getByText("Read a short argument and say where the reasoning is weak.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Think" })).toHaveAttribute("href", "/think");
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toHaveAttribute("placeholder", "The weak part is… because… It would be stronger if…");
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
    await expectHealthy(page, problems);
  });

  test("Save only is disabled when empty, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const save = page.getByRole("button", { name: "Save only" });

    await attempt.fill("");
    await expect(save).toBeDisabled();

    await attempt.fill(FAKE_ATTEMPT);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const fakeAttempts = aside.locator("details").filter({ hasText: "E2E fake argument" });
    await expect.poll(() => fakeAttempts.count(), { timeout: 10_000 }).toBeGreaterThan(0);

    // Delete every fake attempt on the account (earlier runs may have left some), so the test cleans up after itself.
    while ((await fakeAttempts.count()) > 0) {
      const first = fakeAttempts.first();
      await first.locator("summary").click();
      const before = await fakeAttempts.count();
      await first.getByRole("button", { name: "Delete" }).click();
      await first.getByRole("button", { name: /^Tap again to delete/ }).click();
      await expect(fakeAttempts).toHaveCount(before - 1);
    }
    await expect(fakeAttempts).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and follow the attempt state, without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await attempt.fill("E2E fake argument check: the sample size is far too small.");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await attempt.fill("");
    await expectHealthy(page, problems);
  });

  test("the empty history message or saved attempts are shown in Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const aside = page.getByRole("complementary", { name: "Past attempts" });
    await expect(aside.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    const emptyMessage = aside.getByText("Nothing saved yet. Your first attempt will appear here.");
    const entries = aside.locator("details");
    // Earlier runs on this fake account may have left saved attempts; in that case the list shows them instead.
    await expect(emptyMessage.or(entries.first())).toBeVisible();
    if ((await entries.count()) === 0) await expect(emptyMessage).toBeVisible();
    await expectHealthy(page, problems);
  });
});
