import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/studio-performance-acting", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e145");
  });

  test("the page loads with its heading, intro and a way back to Performance", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    await expect(page.getByRole("heading", { level: 1, name: "Acting scenes" })).toBeVisible();
    await expect(page.getByText("Play a short scene with a goal.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Performance" })).toHaveAttribute("href", "/create/studio/performance");
    await expectHealthy(page, problems);
  });

  test("the task shows a scene with a quoted line; the attempt box and actions are shown, AI actions are not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(task.locator("p").first()).toHaveText(/Line: '[^']+'/);
    await expect(page.getByLabel("Your attempt")).toHaveAttribute("placeholder", "What did your character want, and how did you play it?");
    // Text-only exercise: no field and no photo input.
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByLabel("Photo of your work")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Another task" })).toBeEnabled();
    // Sends a prompt to the AI model: only checked as visible and enabled, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the save buttons stay disabled until an attempt is written", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    await expect(page.getByLabel("Your attempt")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("I want the coat back. I hold it out and wait.");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the scene for a different one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
    await expect(task).toHaveText(/Line: '[^']+'/);
    await expectHealthy(page, problems);
  });

  test("saving an attempt with Save only shows it under Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    const attempt = "Mira wants her lost ticket back and plays it with a slow, sad pause before the line.";
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details").filter({ hasText: "Mira wants her lost ticket" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry.getByText(attempt)).toBeVisible();
    // Delete takes two taps: the first asks for confirmation.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(history.locator("details").filter({ hasText: "Mira wants her lost ticket" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the empty state tells the learner their first attempt will appear in Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-performance-acting");
    const history = page.getByRole("complementary", { name: "Past attempts" });
    await expect(history.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The seeded account may already hold attempts from earlier runs; check the empty text only when there are none.
    if ((await history.locator("details").count()) === 0) {
      await expect(history.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
