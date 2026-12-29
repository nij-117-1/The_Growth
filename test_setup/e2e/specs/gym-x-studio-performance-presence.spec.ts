import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. The only attempt this spec saves is marked with FAKE_MARK and deleted again.
const FAKE_ATTEMPT = "E2E fake attempt: stage presence walk in";
const FAKE_MARK = "E2E fake attempt";

/** Opens the page and removes any leftover fake attempts from earlier runs. */
async function openPage(page: Page): Promise<void> {
  await page.goto("/gym/x/studio-performance-presence");
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  for (let i = 0; i < 5; i++) {
    const leftover = past.locator("summary", { hasText: FAKE_MARK });
    const count = await leftover.count();
    if (count === 0) break;
    await leftover.first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(leftover).toHaveCount(count - 1);
  }
}

test.describe("/gym/x/studio-performance-presence", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e148");
  });

  test("the page loads and shows the Stage presence heading, blurb and back link", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("heading", { name: "Stage presence", level: 1 })).toBeVisible();
    await expect(page.getByText("Practise being calm and clear.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Performance" })).toHaveAttribute("href", "/create/studio/performance");
    await expectHealthy(page, problems);
  });

  test("shows the first starter task and cycles to the next with Another task", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Walk in, stop, breathe once, and say your name and one sentence.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Speak for one minute about your breakfast, unhurried.");
    await expectHealthy(page, problems);
  });

  test("shows only the text attempt box, with no field or photo input", async ({ page }) => {
    await openPage(page);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toHaveAttribute("placeholder", "What did you do, and how did it feel?");
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByLabel(/Photo of your work/)).toHaveCount(0);
  });

  test("shows the AI buttons as available without calling a model", async ({ page }) => {
    await openPage(page);
    // "New AI task" and "Get AI feedback" call a model, so they are only checked, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await page.getByLabel("Your attempt").fill("E2E fake attempt text");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });

  test("shows the empty past-attempts state, then saves, lists and deletes a fake attempt without AI", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past).toContainText("Nothing saved yet. Your first attempt will appear here.");

    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    await past.locator("summary", { hasText: FAKE_MARK }).click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past).toContainText("Nothing saved yet. Your first attempt will appear here.");
    await expectHealthy(page, problems);
  });
});
