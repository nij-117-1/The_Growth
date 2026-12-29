import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/x/studio-business-pitch", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e132");
  });

  test("the page loads with its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-pitch");
    await expect(page.getByRole("heading", { level: 1, name: "Pitch practice" })).toBeVisible();
    await expect(page.getByText("Say your idea clearly in a minute.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Business and innovation" })).toHaveAttribute("href", "/create/studio/business");
    await expectHealthy(page, problems);
  });

  test("the task, attempt box and actions are shown; AI actions are present but not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-pitch");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toHaveAttribute("placeholder", "Write your pitch as you would say it.");
    // Public exercise: "Get AI feedback" is the primary button and is disabled until there is text.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Another task" })).toBeEnabled();
    // Sends a prompt to the AI model: only checked as visible and enabled, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByLabel("Photo of your work")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task text for a different pitch task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-pitch");
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before ?? "");
    await expect(task).toHaveText(/pitch|listener|shop owner|school head|friend|jargon|minute|second/i);
    await expectHealthy(page, problems);
  });

  test("saving a pitch with Save only shows it under Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-pitch");
    const pitch = "Hi, I am Ada. Shop owners lose time on paper orders. My app cuts that to one tap.";
    await page.getByLabel("Your attempt").fill(pitch);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details").filter({ hasText: "Hi, I am Ada." }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry.getByText(pitch)).toBeVisible();
    // Delete takes two taps: the first asks for confirmation.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(history.locator("details").filter({ hasText: "Hi, I am Ada." })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the empty state tells the learner their first attempt will appear in Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-business-pitch");
    const history = page.getByRole("complementary", { name: "Past attempts" });
    await expect(history.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // The seeded account may already hold attempts from earlier runs; check the empty text only when there are none.
    if ((await history.locator("details").count()) === 0) {
      await expect(history.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
