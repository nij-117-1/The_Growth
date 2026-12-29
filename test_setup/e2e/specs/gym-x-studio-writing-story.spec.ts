import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-writing-story";
const FIRST_SEED = "A baker finds a note inside a delivered bag of flour.";
const SECOND_SEED = "The last bus of the night takes a different road.";
const STORY = "Mira the lighthouse keeper hears a knock. The door opens onto a harbour that is not on any map.";

/** Deletes every saved attempt shown in Past attempts, so a run starts and ends with an empty list. */
async function clearAttempts(page: import("@playwright/test").Page): Promise<void> {
  const past = page.getByRole("complementary", { name: "Past attempts" });
  // The saved list loads from the server after first paint, so wait for the network to settle first.
  await page.waitForLoadState("networkidle");
  for (let i = 0; i < 50 && (await past.locator("details").count()) > 0; i++) {
    const before = await past.locator("details").count();
    await past.locator("details").first().locator("summary").click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details")).toHaveCount(before - 1, { timeout: 15_000 });
  }
}

test.describe("/gym/x/studio-writing-story", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e159");
  });

  test("the page loads and shows the Story builder heading and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Story builder" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Writing" })).toHaveAttribute("href", "/create/studio/writing");
    await expectHealthy(page, problems);
  });

  test("shows the first seed as the task and Another task moves to the next seed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task.getByText(FIRST_SEED)).toBeVisible();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.getByText(SECOND_SEED)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("save only keeps a written story in past attempts, and it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await clearAttempts(page);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    const saved = past.locator("summary", { hasText: STORY.slice(0, 40) });

    const save = page.getByRole("button", { name: "Save only" });
    await expect(save).toBeDisabled();

    await page.getByLabel("Your attempt").fill(STORY);
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByRole("status")).toHaveText("Saved.", { timeout: 15_000 });
    await expect(saved).toBeVisible();

    // Open the saved attempt and delete it, so the empty state holds on the next run.
    try {
      await saved.click();
      await expect(past.getByText(STORY, { exact: true })).toBeVisible();
    } finally {
      await past.getByRole("button", { name: "Delete" }).click();
      await past.getByRole("button", { name: /Tap again to delete/ }).click();
      await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible({ timeout: 15_000 });
    }
    await expectHealthy(page, problems);
  });

  test("the empty state shows once no attempts are saved", async ({ page }) => {
    await page.goto(ROUTE);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });

  test("AI controls are visible and enabled, but not run", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(STORY);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });
});
