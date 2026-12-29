import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FIRST_TASK = "What did you notice today that others might have missed? What could it become?";
const SECOND_TASK = "What annoyed you a little today? What would fix it?";
const EMPTY = "Nothing saved yet. Your first attempt will appear here.";

/** A fake note whose first 40 characters are unique to this test run, so it can be found among other saved notes. */
function makeNote(tag: string): string {
  return `[${tag}] The kettle clicks twice before it boils. That could be a timer idea.`;
}

function uniqueTag(): string {
  return `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Returns the Past attempts entry whose summary starts with this note's tag. */
function entryFor(page: Page, note: string) {
  return page.getByRole("complementary", { name: "Past attempts" }).locator("details").filter({ hasText: note.slice(0, 40) });
}

/** Deletes the note with two taps, so the fake account is empty again after the test. */
async function deleteNote(page: Page, note: string): Promise<void> {
  const entry = entryFor(page, note);
  if (!(await entry.evaluate((el) => el.hasAttribute("open")))) await entry.locator("summary").click();
  await entry.getByRole("button", { name: "Delete", exact: true }).click();
  await entry.getByRole("button", { name: /Tap again to delete/ }).click();
  await expect(entryFor(page, note)).toHaveCount(0);
}

test.describe("/gym/x/create-journal", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e108");
  });

  test("the page loads, shows its heading, task and empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-journal");
    await expect(page.getByRole("heading", { name: "Inspiration Journal", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toContainText(FIRST_TASK);
    await expect(page.getByRole("complementary", { name: "Past attempts" }).getByText(EMPTY)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task shows the next starter question", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-journal");
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
    await expectHealthy(page, problems);
  });

  test("Save only keeps the note and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto("/gym/x/create-journal");
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    await expect(entryFor(page, note)).toHaveCount(1);
    await expectHealthy(page, problems);
    await deleteNote(page, note);
  });

  test("a saved note is still listed after reloading the page", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto("/gym/x/create-journal");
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

  test("Delete asks for a second tap before removing a saved note", async ({ page }) => {
    const problems = watchPage(page);
    const note = makeNote(uniqueTag());
    await page.goto("/gym/x/create-journal");
    await page.getByLabel("Your attempt").fill(note);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const entry = entryFor(page, note);
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(entry.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entryFor(page, note)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are shown and enabled once there is text, but are not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/x/create-journal");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill(makeNote("check"));
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByText("This can be personal.", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Photo of your work", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
