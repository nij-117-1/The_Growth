import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FIRST_TASK = "Write a chorus about coming home late.";
const SECOND_TASK = "Write a verse where an object remembers someone.";

// Attempts persist for the fake user across tests and runs. Remove this exercise's saved attempts so each test starts empty.
async function deleteAttemptEntry(past: Locator, entry: Locator) {
  await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete" }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
}

async function clearPastAttempts(page: Page) {
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  // The saved list loads from the server after the page; wait for it before counting entries.
  await page.waitForLoadState("networkidle");
  while ((await past.locator("details").count()) > 0) {
    const before = await past.locator("details").count();
    await deleteAttemptEntry(past, past.locator("details").first());
    await expect(past.locator("details")).toHaveCount(before - 1);
  }
}

async function deleteOwnAttempt(past: Locator, text: string) {
  const entry = past.locator("details").filter({ hasText: text });
  await deleteAttemptEntry(past, entry);
  await expect(past.locator("details").filter({ hasText: text })).toHaveCount(0);
}

test.describe("/gym/x/studio-music-songwriting", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e144");
    await page.goto("/gym/x/studio-music-songwriting");
    await clearPastAttempts(page);
  });

  test("the page loads and shows its heading, task and back link to Music", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    await expect(page.getByRole("heading", { name: "Songwriting" })).toBeVisible();
    await expect(page.getByText("Write lyrics with a clear idea.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expect(page.getByRole("link", { name: /Music/ })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("Another task changes the task to the next starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
    await expectHealthy(page, problems);
  });

  test("empty state: no past attempts, and both save buttons stay disabled until something is written", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("saving lyrics without AI shows them in past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    const lyrics = "Lights on the platform, a key in my hand, the kettle is warm where you left it";
    await page.getByLabel("Your attempt").fill(lyrics);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.locator("summary")).toContainText(lyrics.slice(0, 30));
    await expect(past.getByText("Nothing saved yet.")).toHaveCount(0);
    await deleteOwnAttempt(past, lyrics.slice(0, 30));
    await expectHealthy(page, problems);
  });

  test("a saved lyric can be deleted after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    await page.getByLabel("Your attempt").fill("Hum the bridge once more, then let the chorus fall");
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await deleteOwnAttempt(past, "Hum the bridge once more");
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and enabled but not exercised", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-songwriting");
    await page.getByLabel("Your attempt").fill("A short verse about a train window");
    // Visible and enabled only. Not clicked: they send the attempt or task to an AI model.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
