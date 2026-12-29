import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-photo-composition";
const FIRST_TASK = "Shoot a subject on a third line with space to look into.";
const SECOND_TASK = "Use a line in the scene to lead to your subject.";
const EMPTY = "Nothing saved yet. Your first attempt will appear here.";

/** A fake attempt whose first 40 characters are unique to this run, so it can be found among other notes. */
function makeNote(tag: string): string {
  return `[${tag}] Put the lamp on the left third so the window light leads to the cup.`;
}

function uniqueTag(): string {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Returns the Past attempts entry whose summary starts with this note's text. */
function entryFor(page: Page, note: string) {
  return page.getByRole("complementary", { name: "Past attempts" }).locator("details").filter({ hasText: note.slice(0, 40) });
}

/** Deletes the attempt with two taps, so the fake account is left as it was. */
async function deleteNote(page: Page, note: string): Promise<void> {
  const entry = entryFor(page, note);
  if (!(await entry.evaluate((el) => el.hasAttribute("open")))) await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete", exact: true }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
  await expect(entryFor(page, note)).toHaveCount(0);
}

test.describe("/gym/x/studio-photo-composition", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e149");
  });

  test("the page loads, shows its heading, task, photo field and empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Composition trainer", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Past attempts" }).getByText(EMPTY)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task shows the next starter task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
    await expectHealthy(page, problems);
  });

  test("the back link goes to the Photo and film studio", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const back = page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: /Photo and film/ });
    await expect(back).toHaveAttribute("href", "/create/studio/photo");
    await back.click();
    await expect(page).toHaveURL(/\/create\/studio\/photo/);
    await expectHealthy(page, problems);
  });

  test("Save only keeps the attempt and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    await expect(entryFor(page, note)).toHaveCount(1);
    await expectHealthy(page, problems);
    await deleteNote(page, note);
  });

  test("AI buttons are shown and enabled once an attempt is written, but not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill("A fake test note about a window and a cup.");
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
