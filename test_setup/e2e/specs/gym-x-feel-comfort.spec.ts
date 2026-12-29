import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/feel-comfort is the dynamic exercise page (gym/x/[id]) showing the "Comfort someone" exercise.
// "Get AI feedback" and "New AI task" call an AI model: they are only checked for visibility and state, never clicked.
const ROUTE = "/gym/x/feel-comfort";
const FAKE_NOTE = "E2E fake note: I am so sorry, I could drop off soup on Tuesday.";

test.describe("/gym/x/feel-comfort", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e112");
  });

  test("the page loads with its title, task, back link and first-run empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Comfort someone" })).toBeVisible();
    await expect(page.getByText("Support a person who is grieving or ill.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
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

    await attempt.fill(FAKE_NOTE);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = page.locator("aside details").filter({ hasText: "E2E fake note" }).first();
    await expect(entry).toBeVisible();

    // Delete every fake note on the account (earlier runs may have left some), so the test cleans up after itself.
    const fakeNotes = page.locator("aside details").filter({ hasText: "E2E fake note" });
    await expect.poll(() => fakeNotes.count(), { timeout: 10_000 }).toBeGreaterThan(0);
    while ((await fakeNotes.count()) > 0) {
      const first = fakeNotes.first();
      await first.locator("summary").click();
      const before = await fakeNotes.count();
      await first.getByRole("button", { name: "Delete" }).click();
      await first.getByRole("button", { name: /^Tap again to delete/ }).click();
      await expect(fakeNotes).toHaveCount(before - 1);
    }
    await expect(fakeNotes).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and follow the empty attempt state, without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("textbox", { name: "Your attempt" }).fill("");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
