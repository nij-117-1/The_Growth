import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Deletes every saved attempt on this page so each test starts from the empty state. */
async function clearAttempts(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/gym/x/studio-music-melody");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past).toBeVisible();
  // The saved list loads after the page (the empty message shows first), so wait for the network to settle.
  await page.waitForLoadState("networkidle");
  for (let i = 0; i < 20; i++) {
    const summaries = past.locator("summary");
    if ((await summaries.count()) === 0) break;
    const before = await summaries.count();
    await summaries.first().click();
    await past.getByRole("button", { name: "Delete" }).first().click();
    await past.getByRole("button", { name: /Tap again to delete/ }).first().click();
    await expect(summaries).toHaveCount(before - 1);
  }
  await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
}

test.describe("/gym/x/studio-music-melody", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e142");
    await clearAttempts(page);
  });

  test("the page loads and shows its heading, task and setup text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    await expect(page.getByRole("heading", { name: "Melody and chord builder" })).toBeVisible();
    await expect(page.getByText("Write a short tune or chord loop.", { exact: false })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText("Make a four-chord loop in C major that sounds hopeful.");
    await expectHealthy(page, problems);
  });

  test("Another task changes the task to the next starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Make a four-chord loop in C major that sounds hopeful.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Write an eight-note melody that ends on C.");
    await expectHealthy(page, problems);
  });

  test("empty state: no past attempts, and Save only stays disabled until something is written", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("saving a melody without AI shows it in past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    const attempt = "C G Am F, four bars, hopeful and bright";
    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.locator("summary").first()).toContainText(attempt.slice(0, 30));
    await expect(past.getByText("Nothing saved yet.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a saved attempt can be deleted after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    await page.getByLabel("Your attempt").fill("A minor, three chords: Am F G");
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await past.locator("summary").first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and enabled but not exercised", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-melody");
    await page.getByLabel("Your attempt").fill("G C D G");
    // Visible and enabled only. Not clicked: they send the attempt to an AI model.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
