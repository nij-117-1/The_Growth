import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /gym/x/[id] with id "feel-apologise" (Apologise well, a private exercise).
// "Save only" stores a fake attempt locally. "Get AI feedback" and "New AI task" call an AI model,
// so they are only checked for visibility and enabled state, and are never clicked.
const EXERCISE = "/gym/x/feel-apologise";
// Unique per run, so leftovers from earlier runs never match this test's entry.
const RUN_TAG = `E2E fake apology ${Date.now()}`;
const FAKE_ATTEMPT = `${RUN_TAG}: I forgot the picnic plans and I am sorry. I will set a reminder next time.`;

test.describe("/gym/x/feel-apologise", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e111");
  });

  test("the exercise page loads with its title, task and controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    await expect(page.getByRole("heading", { level: 1, name: "Apologise well" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task shows a starter apology prompt", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).not.toHaveText("");
    await expect(task).toContainText(/apolog|sorry|forgot|snapped|missed|shared/i);
  });

  test("Another task swaps the task text", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
  });

  test("Save only stays disabled until text is typed, then stores a fake attempt that can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();

    await attempt.fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const aside = page.getByRole("complementary", { name: "Past attempts" });
    const entry = aside.locator("details").filter({ hasText: RUN_TAG }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(aside.locator("details").filter({ hasText: RUN_TAG })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI feedback and new-task controls are shown and enabled once text is typed, but not clicked", async ({ page }) => {
    await page.goto(EXERCISE);
    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    // Not clicked on purpose: both would call the AI model.
  });

  test("an unknown exercise id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/e2e-no-such-exercise");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
