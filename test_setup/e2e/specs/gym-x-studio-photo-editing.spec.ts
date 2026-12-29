import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/studio-photo-editing renders the "Editing practice" exercise (Photo and film).
// No AI call is made: "Get AI feedback" and "New AI task" are only checked for visibility and state.
const ROUTE = "/gym/x/studio-photo-editing";
const STARTERS = [
  "Crop one photo until only the main idea remains.",
  "Edit a day photo to feel like a memory, gently.",
  "Cut a one-minute clip to 20 seconds.",
  "Turn a colour photo black and white and fix the contrast.",
  "Reorder five photos to change the story.",
];
const FAKE_ATTEMPT = "E2E fake editing: I cut the empty sky and kept the bird.";
// A tiny fake PNG header; the page only checks the file type and size before showing it.
const FAKE_PHOTO = { name: "e2e-fake.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a", "hex") };

test.describe("/gym/x/studio-photo-editing", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e150");
  });

  test("the page loads with its heading, task, description and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Editing practice" })).toBeVisible();
    await expect(page.getByText("Make an edit that serves the story. About 15 minutes.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Photo and film" })).toHaveAttribute("href", "/create/studio/photo");
    await expectHealthy(page, problems);
  });

  test("Another task replaces the task with a different editing starter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    const before = ((await task.locator("p").first().textContent()) ?? "").trim();
    expect(STARTERS).toContain(before);
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = ((await task.locator("p").first().textContent()) ?? "").trim();
    expect(STARTERS).toContain(after);
    await expectHealthy(page, problems);
  });

  test("the attempt form shows the text and photo inputs, and enables buttons only after typing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const aiButton = page.getByRole("button", { name: "Get AI feedback" });
    const saveButton = page.getByRole("button", { name: "Save only" });
    await expect(aiButton).toBeDisabled();
    await expect(saveButton).toBeDisabled();
    await expect(page.getByLabel("Your attempt")).toHaveAttribute("placeholder", "What did you change and why?");
    await expect(page.getByLabel("Photo of your work (optional)")).toBeVisible();
    await expect(page.getByLabel("Your field")).toHaveCount(0);

    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await expect(aiButton).toBeEnabled();
    await expect(saveButton).toBeEnabled();
    await page.getByLabel("Your attempt").fill("");
    await expect(saveButton).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("attaching a fake photo enables saving without text and shows no error", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByLabel("Photo of your work (optional)").setInputFiles(FAKE_PHOTO);
    // Next.js adds an empty role="alert" route announcer; only an alert with text is the app's error.
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Save only stores a fake attempt under Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    const fakeEntries = page.locator("aside details").filter({ hasText: "E2E fake editing" });
    await page.goto(ROUTE);
    // The attempt list loads after the page; wait for it before counting.
    await expect(page.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = fakeEntries.first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry).toHaveAttribute("open", "");
    await expect(entry.getByText(FAKE_ATTEMPT)).toBeVisible();

    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(fakeEntries).toHaveCount(0, { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("with no saved attempts, Past attempts shows the first-run message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.waitForLoadState("networkidle");
    // Remove every attempt on this exercise for the fake account so the empty state is shown.
    const entries = page.locator("aside details");
    for (let left = await entries.count(); left > 0; left--) {
      const entry = entries.first();
      await entry.locator("summary").click();
      await entry.getByRole("button", { name: "Delete" }).click();
      await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
      await expect(entries).toHaveCount(left - 1, { timeout: 10_000 });
    }
    await expect(page.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
