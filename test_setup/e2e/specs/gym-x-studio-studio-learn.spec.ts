import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route under test: /gym/x/studio-art-learn (studio "art", Drawing and art).
const ROUTE = "/gym/x/studio-art-learn";
const TITLE = "Learn a technique: Drawing and art";
const FIRST_TASK = "Today's technique: hatching and cross-hatching.";
const SECOND_TASK = "Today's technique: one-point perspective.";
const EMPTY = "Nothing saved yet. Your first attempt will appear here.";

/** A fake attempt whose first 40 characters are unique to this run. */
function makeNote(tag: string): string {
  return `[${tag}] Short parallel strokes on the sphere's shadow side, then a second layer at an angle.`;
}

function uniqueTag(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function pastAttempts(page: Page) {
  return page.getByRole("complementary", { name: "Past attempts" });
}

/** Returns the Past attempts entry whose summary contains this note's first 40 characters. */
function entryFor(page: Page, note: string) {
  return pastAttempts(page).locator("details").filter({ hasText: note.slice(0, 40) });
}

/** Deletes the note with two taps so the fake account is left as it was. */
async function deleteNote(page: Page, note: string): Promise<void> {
  const entry = entryFor(page, note);
  if (!(await entry.evaluate((el) => el.hasAttribute("open")))) await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete", exact: true }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
  await expect(entryFor(page, note)).toHaveCount(0);
}

test.describe("/gym/x/studio-art-learn", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e125");
  });

  test("the page loads with its title, first task and attempt controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: TITLE, level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task shows the next technique", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
    await expectHealthy(page, problems);
  });

  test("the empty history shows its first-run message, or no entries are listed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(pastAttempts(page).getByRole("heading", { name: "Past attempts" })).toBeVisible();
    if ((await pastAttempts(page).locator("details").count()) === 0) {
      await expect(pastAttempts(page).getByText(EMPTY)).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("Save only keeps the attempt and lists it under Past attempts, without AI", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    await expect(entryFor(page, note)).toHaveCount(1);
    await expectHealthy(page, problems);
    await deleteNote(page, note);
  });

  test("a saved attempt is still listed after reloading the page", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    await page.reload();
    const entry = entryFor(page, note);
    await expect(entry).toHaveCount(1);
    await entry.locator("summary").click();
    await expect(entry.locator("p.whitespace-pre-wrap").filter({ hasText: note })).toBeVisible();
    await expectHealthy(page, problems);
    await deleteNote(page, note);
  });

  test("Get AI feedback and New AI task are shown and enabled once there is an attempt (not clicked)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const aiFeedback = page.getByRole("button", { name: "Get AI feedback", exact: true });
    await expect(aiFeedback).toBeVisible();
    await expect(aiFeedback).toBeDisabled();
    await page.getByLabel("Your attempt").fill("A quick test attempt, not sent to the model.");
    await expect(aiFeedback).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByText("“Get AI feedback” sends your task, field and attempt to your AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
