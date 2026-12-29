import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const STARTERS = [
  "Play your current piece once through. Where did you stop or slow down?",
  "Play a scale with a metronome. At what speed did it get uneven?",
  "Sing one song. Which notes were hard to reach?",
  "Practise one hard bar ten times. What changed?",
  "Record yourself, listen back, and describe the first thing you noticed.",
];
const FAKE_ATTEMPT = "E2E fake attempt: I played the C scale at 60 beats a minute and rushed the top.";

test.describe("/gym/x/studio-music-practice", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e143");
  });

  test("the page loads and shows its heading, task and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-practice");
    await expect(page.getByRole("heading", { level: 1, name: "Practice feedback" })).toBeVisible();
    await expect(page.getByText("No audio is sent; feedback is based only on your words.")).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const shown = (await task.locator("p").innerText()).trim();
    expect(STARTERS).toContain(shown);
    await expect(page.getByRole("link", { name: "← Music" })).toHaveAttribute("href", "/create/studio/music");
    await expectHealthy(page, problems);
  });

  test("empty state: no saved attempts yet and both submit buttons are off until text is entered", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-practice");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("another task button moves to a different practice task", async ({ page }) => {
    await page.goto("/gym/x/studio-music-practice");
    const task = page.getByRole("region", { name: "Your task" }).locator("p");
    await expect(task).toBeVisible();
    const before = (await task.innerText()).trim();
    expect(STARTERS).toContain(before);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).not.toHaveText(before);
    expect(STARTERS).toContain((await task.innerText()).trim());
  });

  test("save only stores a fake attempt, lists it, and can be deleted again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/studio-music-practice");
    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeAttached({ timeout: 15_000 });

    const past = page.getByRole("complementary", { name: "Past attempts" });
    const entry = past.locator("details").filter({ hasText: "E2E fake attempt" });
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry.getByText(FAKE_ATTEMPT)).toBeVisible();

    // Clean up the fake attempt so the empty-state test stays valid on later runs.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("AI buttons are visible and enabled but not clicked", async ({ page }) => {
    await page.goto("/gym/x/studio-music-practice");
    await page.getByLabel("Your attempt").fill("E2E fake text, not sent anywhere.");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });
});
