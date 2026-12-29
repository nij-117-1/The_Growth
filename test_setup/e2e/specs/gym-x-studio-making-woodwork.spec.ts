import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-making-woodwork";
const FIRST_TASK = "Write a cut list for a small wall shelf.";
const SECOND_TASK = "Sand one offcut to a smooth finish, grit by grit.";
const EMPTY_NOTE = "Nothing saved yet. Your first attempt will appear here.";

/**
 * The fake account keeps attempts between tests, so clear them with the app's own two-tap Delete.
 * The list loads after the page renders, so wait for the network to settle first, then confirm
 * after a reload that the server really has no attempts left.
 */
async function clearPastAttempts(page: Page): Promise<void> {
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await page.waitForLoadState("networkidle");
  while ((await past.locator("details").count()) > 0) {
    const before = await past.locator("details").count();
    await past.locator("details summary").first().click();
    await past.getByRole("button", { name: "Delete", exact: true }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.locator("details")).toHaveCount(before - 1, { timeout: 10_000 });
  }
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(past.getByText(EMPTY_NOTE)).toBeVisible();
}

test.describe("/gym/x/studio-making-woodwork", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e141");
  });

  test("the page loads, shows the Woodwork heading and a starter task", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Woodwork", exact: true })).toBeVisible();
    await expect(page.getByText(FIRST_TASK, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Making" })).toHaveAttribute("href", "/create/studio/making");
    await expectHealthy(page, problems);
  });

  test("empty state: no past attempts yet, and save buttons wait for an attempt", async ({ page }) => {
    await page.goto(ROUTE);
    await clearPastAttempts(page);
    await expect(page.getByText(EMPTY_NOTE)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByLabel("Your attempt")).toHaveValue("");
  });

  test("Another task swaps to a different starter", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task.getByText(FIRST_TASK, { exact: true })).toBeVisible();
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task.getByText(SECOND_TASK, { exact: true })).toBeVisible();
    await expect(task.getByText(FIRST_TASK, { exact: true })).toHaveCount(0);
  });

  test("Save only stores a fake attempt and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await clearPastAttempts(page);
    await page.getByLabel("Your attempt").fill("Two boards 60 cm, one 20 cm. Clamp before sawing.");
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.locator("summary").filter({ hasText: "Two boards 60 cm" })).toHaveCount(1);
    await expect(past.getByText(EMPTY_NOTE)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Delete asks for a second tap before removing a saved attempt", async ({ page }) => {
    await page.goto(ROUTE);
    await clearPastAttempts(page);
    await page.getByLabel("Your attempt").fill("Mark and saw one straight cut, then check it with a square.");
    await page.getByRole("button", { name: "Save only" }).click();
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await past.locator("summary").filter({ hasText: "Mark and saw" }).click();
    await past.getByRole("button", { name: "Delete", exact: true }).click();
    // First tap only asks for confirmation; the attempt must still be there.
    await expect(past.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await expect(past.locator("summary").filter({ hasText: "Mark and saw" })).toBeVisible();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(EMPTY_NOTE)).toBeVisible();
  });

  test("AI controls and the photo input are shown and enabled, but not used here", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill("Plan a phone stand from a single board.");
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByText(/sends your task, field and attempt to your AI model/)).toBeVisible();
  });

  test("clear danger wording shows the help note", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill("I want to hurt myself");
    await expect(page.getByRole("alert").filter({ hasText: "You matter, and you don't have to handle this alone." })).toBeVisible();
  });
});
