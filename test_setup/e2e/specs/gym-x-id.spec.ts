import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Uses the real exercise "think-argument" (Argument Checker). No AI call is made:
// "Get AI feedback" and "New AI task" are only checked for visibility and state.
const EXERCISE = "/gym/x/think-argument";
const FAKE_ATTEMPT = "E2E fake argument: the bridge is safe because it has never fallen down.";

test.describe("/gym/x/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e106");
  });

  test("the exercise page loads with its title and task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(EXERCISE);
    await expect(page.getByRole("heading", { level: 1, name: "Argument Checker" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown exercise id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/e2e-no-such-exercise");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text", async ({ page }) => {
    await page.goto(EXERCISE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
  });

  test("Save only stores a fake attempt in past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    const fakeEntries = page.locator("aside details").filter({ hasText: "E2E fake argument" });
    const removeFakeEntries = async () => {
      for (let left = await fakeEntries.count(); left > 0; left--) {
        const entry = fakeEntries.first();
        await entry.locator("summary").click();
        await entry.getByRole("button", { name: "Delete" }).click();
        await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
        await expect(fakeEntries).toHaveCount(left - 1, { timeout: 10_000 });
      }
    };

    await page.goto(EXERCISE);
    // Clear fake entries left by any earlier run, so the count below is exact.
    await expect(page.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The attempt list loads after the page; wait for it before counting.
    await page.waitForLoadState("networkidle");
    await removeFakeEntries();

    await page.getByRole("textbox", { name: "Your attempt" }).fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = page.locator("aside details").filter({ hasText: "E2E fake argument" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry).toHaveAttribute("open", "");

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.locator("aside details").filter({ hasText: "E2E fake argument" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("feedback and new-task controls are shown, and enabled state follows the attempt", async ({ page }) => {
    await page.goto(EXERCISE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    await attempt.fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    // Not clicked on purpose: both would call the AI model.
  });
});
