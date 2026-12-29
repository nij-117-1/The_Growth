import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-photo-story";
const STARTERS = [
  "Tell the story of a meal in five photos.",
  "Show a morning without showing a face.",
  "Show something being repaired.",
  "Show waiting in four frames.",
  "Show a goodbye using only objects.",
];
const EMPTY = "Nothing saved yet. Your first attempt will appear here.";

/** A fake attempt whose first 40 characters are unique to this run, so it can be found and deleted. */
function makeAttempt(tag: string): string {
  return `[${tag}] Frame 1: a full plate. Frame 2: an empty plate. Frame 3: a clean sink.`;
}

function uniqueTag(): string {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function pastAttemptFor(page: Page, attempt: string) {
  return page.getByRole("complementary", { name: "Past attempts" }).locator("details").filter({ hasText: attempt.slice(0, 40) });
}

/** Deletes the attempt with two taps, so the fake account is left as it was. */
async function deleteAttempt(page: Page, attempt: string): Promise<void> {
  const entry = pastAttemptFor(page, attempt);
  if (!(await entry.evaluate((el) => el.hasAttribute("open")))) await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete", exact: true }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
  await expect(pastAttemptFor(page, attempt)).toHaveCount(0);
}

test.describe("/gym/x/studio-photo-story", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e152");
  });

  test("the page loads, shows the Visual story heading and a link back to Photo and film", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Visual story" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Photo and film" })).toHaveAttribute("href", "/create/studio/photo");
    await expect(page.getByText("Tell a story with pictures only.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task section shows a starter task, Another task changes it, and New AI task is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    const taskText = task.locator("p").first();
    await expect(taskText).toHaveText(/\S/);
    const before = await taskText.innerText();

    await task.getByRole("button", { name: "Another task" }).click();
    await expect(taskText).not.toHaveText(before);
    await expect(taskText).toHaveText(new RegExp(STARTERS.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")));

    // Not clicked: it sends a request to the AI model. Only checked as visible and enabled.
    await expect(task.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the attempt controls are disabled until there is an attempt, and the photo input accepts a PNG but refuses a GIF", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    const photo = page.getByLabel(/Photo of your work/);
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");

    await photo.setInputFiles({ name: "frame.gif", mimeType: "image/gif", buffer: Buffer.from([0x47, 0x49, 0x46, 0x38]) });
    await expect(page.locator('p[role="alert"]')).toHaveText("Use a JPEG, PNG or WEBP image.");

    await photo.setInputFiles({
      name: "frame.png",
      mimeType: "image/png",
      buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    });
    await expect(page.locator('p[role="alert"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saving a fake attempt shows Saved. and lists it under Past attempts, and it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = makeAttempt(uniqueTag());

    await page.getByLabel("Your attempt").fill(attempt);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = pastAttemptFor(page, attempt);
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry.getByText(attempt, { exact: true })).toBeVisible();

    await deleteAttempt(page, attempt);
    await expectHealthy(page, problems);
  });

  test("with no saved attempts the Past attempts panel shows its empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const panel = page.getByRole("complementary", { name: "Past attempts" });
    await expect(panel.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    // Only meaningful when the fake account has no saved attempts left from earlier runs.
    const details = panel.locator("details");
    if ((await details.count()) === 0) {
      await expect(panel.getByText(EMPTY)).toBeVisible();
    } else {
      await expect(details.first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });
});
