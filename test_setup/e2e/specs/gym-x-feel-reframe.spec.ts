import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/feel-reframe is the dynamic exercise page (gym/x/[id]) showing the "Reframe" exercise.
// This exercise is private: "Save only" stores the attempt; "Get AI feedback" calls an AI model, so it is only checked
// for visibility and state, never clicked. "New AI task" also calls a model and is never clicked.
const ROUTE = "/gym/x/feel-reframe";
const FAKE_NOTE = "E2E fake reframe note: my friend was busy with work, not ignoring me.";

test.describe("/gym/x/feel-reframe", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e118");
  });

  test("the page loads with its title, task, back link and the Reframe guidance", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Reframe" })).toBeVisible();
    await expect(page.getByText("Look at a hard moment in another fair way.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toHaveAttribute("placeholder", "What happened… What I told myself… Another way to see it…");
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

    const fakeNotes = page.locator("aside details").filter({ hasText: "E2E fake reframe note" });
    await expect.poll(() => fakeNotes.count(), { timeout: 10_000 }).toBeGreaterThan(0);

    // Delete every fake note on the account (earlier runs may have left some), so the test cleans up after itself.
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

  test("AI controls are shown and follow the attempt state, without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await attempt.fill("E2E fake reframe check: I would ask them directly.");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await attempt.fill("");
    await expectHealthy(page, problems);
  });

  test("the empty history message shows when no attempts are saved", async ({ page }) => {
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
