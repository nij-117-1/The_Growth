import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FAKE_ATTEMPT = "E2E fake attempt: eight counts that travel";
const FAKE_MARK = "· E2E fake attempt";

/** Opens the page, then removes only this spec's fake saved attempts so each run starts clean. */
async function openPage(page: Page): Promise<void> {
  await page.goto("/gym/x/studio-performance-dance");
  await expect(page.getByRole("heading", { name: "Dance ideas", level: 1 })).toBeVisible();
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  const leftover = await past.getByText(FAKE_MARK).count();
  for (let i = 0; i < Math.min(leftover, 5); i++) {
    await past.getByText(FAKE_MARK).first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(leftover - i - 1);
  }
}

test.describe("/gym/x/studio-performance-dance", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e146");
  });

  test("the page loads with its heading, blurb and time", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("heading", { name: "Dance ideas", level: 1 })).toBeVisible();
    await expect(page.getByText("Build a short movement phrase. About 15 minutes.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the first starter task and cycles to the next with Another task", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Make 8 counts that travel, then 8 that stay still.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Dance a word: melt. Use only your arms and back.");
    await expectHealthy(page, problems);
  });

  test("is a text-only form: an attempt box, no field box and no photo input", async ({ page }) => {
    await openPage(page);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByLabel(/Photo of your work/)).toHaveCount(0);
  });

  test("shows the empty state for past attempts after cleanup", async ({ page }) => {
    await openPage(page);
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toContainText("Nothing saved yet.");
  });

  test("Save only stores an attempt in Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText(FAKE_MARK)).toHaveCount(1);
    await past.getByText(FAKE_MARK).first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and enabled, and the back link goes to Performance, without calling a model", async ({ page }) => {
    await openPage(page);
    // "New AI task" and "Get AI feedback" call a model, so they are only checked, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("E2E fake attempt text");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "← Performance" })).toHaveAttribute("href", "/create/studio/performance");
  });
});
