import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/feel-limits is the dynamic exercise page (gym/x/[id]) showing the "Know your limits" exercise.
// This exercise is private: "Save only" keeps the attempt in the account, "Get AI feedback" and "New AI task"
// call an AI model, so they are only checked for visibility and state, never clicked.
const ROUTE = "/gym/x/feel-limits";
const FAKE_NOTE = "E2E fake note: My limit is two evenings a week. I would say I need my Tuesday free.";

test.describe("/gym/x/feel-limits", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e115");
  });

  test("the page loads with its title, blurb, task, back link and past-attempts panel", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Know your limits" })).toBeVisible();
    await expect(page.getByText(/Decide your limit before someone asks\. About 4 minutes\./)).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" }).getByText(/^Time: how many evenings a week can you give others/)).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The empty first-run text is not asserted: this shared fake account keeps attempts between runs.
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

  test("the private-exercise notice and the attempt box are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toHaveAttribute("placeholder", "My limit is… I would say…");
    await expect(page.getByText("This can be personal. “Save only” keeps it in your account.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Save only stays disabled when empty, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const save = page.getByRole("button", { name: "Save only" });
    const fakeEntries = page.locator("aside details").filter({ hasText: "E2E fake note" });

    // Remove fake attempts left by earlier runs so this run starts clean.
    while ((await fakeEntries.count()) > 0) {
      const old = fakeEntries.first();
      await old.locator("summary").click();
      await old.getByRole("button", { name: "Delete" }).click();
      await old.getByRole("button", { name: /^Tap again to delete/ }).click();
      await expect(old).toHaveCount(0);
    }

    await attempt.fill("");
    await expect(save).toBeDisabled();

    const note = `${FAKE_NOTE} (${Date.now()})`;
    await attempt.fill(note);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = page.locator("aside details").filter({ hasText: note });
    await expect(entry).toHaveCount(1);

    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.locator("aside details").filter({ hasText: note })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and follow the attempt state, without being clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();

    await attempt.fill(FAKE_NOTE);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
