import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/feel-say-no is the dynamic exercise page (gym/x/[id]) showing the "Say no kindly" exercise.
// This exercise is private: "Save only" keeps the attempt in the account, "Get AI feedback" and "New AI task"
// call an AI model, so they are only checked for visibility and state, never clicked.
const ROUTE = "/gym/x/feel-say-no";
const FAKE_NOTE = "E2E fake note: Thank you for asking. I can't take this on today, but I can look at it on Friday.";
const FIRST_STARTER = "A colleague asks you to take over their task today. You have no room. Write what you would say.";
const SECOND_STARTER = "A friend invites you out and you need a quiet night. Write your reply.";

/** Removes any fake attempts left by earlier runs, through the page's own Delete control, so each test starts clean. */
async function clearFakeEntries(page: import("@playwright/test").Page): Promise<void> {
  await page.goto(ROUTE);
  // Wait for the saved-history list to load (either an entry or the empty message) before counting.
  await expect(page.getByRole("complementary", { name: "Past attempts" }).locator("details, p").first()).toBeVisible();
  const fake = page.locator("aside details").filter({ hasText: "E2E fake note" });
  for (let i = 0; i < 20 && (await fake.count()) > 0; i++) {
    const before = await fake.count();
    const entry = fake.first();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(fake).toHaveCount(before - 1);
  }
  await expect(fake).toHaveCount(0);
}

test.describe("/gym/x/feel-say-no", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e120");
    await clearFakeEntries(page);
  });

  test("the page loads with its title, blurb, first task, back link and first-run empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Say no kindly" })).toBeVisible();
    await expect(page.getByText(/Turn something down clearly, without over-explaining\. About 4 minutes\./)).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(task.getByText(FIRST_STARTER, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).toHaveText(FIRST_STARTER);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toHaveText(SECOND_STARTER);
    await expectHealthy(page, problems);
  });

  test("the private-exercise notice and the attempt box with its placeholder are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toHaveAttribute("placeholder", "Thank you for asking. I can't…");
    await expect(page.getByText("This can be personal. “Save only” keeps it in your account.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Save only stays disabled when empty, then stores a fake attempt that can be deleted", async ({ page }) => {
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
    await entry.locator("summary").click();
    await expect(entry).toHaveAttribute("open", "");

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.locator("aside details").filter({ hasText: "E2E fake note" })).toHaveCount(0);
    await expect(page.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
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
