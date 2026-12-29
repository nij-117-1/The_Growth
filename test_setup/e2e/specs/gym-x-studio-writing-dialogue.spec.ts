import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-writing-dialogue";
const STARTERS = [
  "Two siblings decide who keeps the family clock.",
  "Someone asks for a day off without saying why.",
  "Neighbours discuss a fence and really discuss a friendship.",
  "A customer returns a gift that was never bought there.",
  "Two friends meet after a year of silence.",
];
const SCENE = "A: Keep the clock, then.\nB: You never say what you want.";

const task = (page: Page) => page.getByRole("region", { name: "Your task" });
const attempts = (page: Page) => page.getByRole("complementary", { name: "Past attempts" });
const attemptField = (page: Page) => page.getByLabel("Your attempt", { exact: true });

/** Removes every saved attempt for this fake account, using the two-tap delete. */
async function clearAttempts(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await page.waitForLoadState("networkidle");
  const list = attempts(page);
  for (let guard = 0; guard < 50; guard++) {
    const count = await list.locator("details").count();
    if (count === 0) break;
    const item = list.locator("details").first();
    await item.locator("summary").click();
    await item.getByRole("button", { name: "Delete", exact: true }).click();
    await item.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(list.locator("details")).toHaveCount(count - 1);
  }
}

async function saveScene(page: Page, scene: string): Promise<void> {
  await attemptField(page).fill(scene);
  await page.getByRole("button", { name: "Save only", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
}

test.describe("/gym/x/studio-writing-dialogue", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e157");
  });

  test("the page loads and shows its heading, blurb and time", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Dialogue practice" })).toBeVisible();
    await expect(page.getByText("Write talk that hides and shows. About 10 minutes.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the task is one of the starter scenes, and Another task swaps it", async ({ page }) => {
    await page.goto(ROUTE);
    const current = task(page).locator("p").first();
    await expect(current).toBeVisible();
    await expect.poll(async () => STARTERS.includes((await current.textContent()) ?? "")).toBe(true);
    const before = await current.textContent();

    await task(page).getByRole("button", { name: "Another task", exact: true }).click();
    await expect(current).not.toHaveText(before ?? "");
    await expect.poll(async () => STARTERS.includes((await current.textContent()) ?? "")).toBe(true);
  });

  test("the attempt box and buttons follow the text, and Save only keeps the scene", async ({ page }) => {
    const problems = watchPage(page);
    await clearAttempts(page);
    await page.goto(ROUTE);
    await attemptField(page).fill("");
    await expect(page.getByRole("button", { name: "Save only", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeDisabled();

    await attemptField(page).fill(SCENE);
    await expect(page.getByRole("button", { name: "Save only", exact: true })).toBeEnabled();
    // Get AI feedback calls the model, so it is only checked for being enabled, never clicked.
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeEnabled();

    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const saved = attempts(page).locator("details").filter({ hasText: "You never say what you want." });
    await expect(saved).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("a saved attempt needs a second tap to delete", async ({ page }) => {
    await clearAttempts(page);
    await page.goto(ROUTE);
    await saveScene(page, SCENE);
    const item = attempts(page).locator("details").filter({ hasText: "You never say what you want." }).first();
    await item.locator("summary").click();
    await item.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(item.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await expect(item).toBeVisible();
    await item.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(attempts(page).locator("details").filter({ hasText: "You never say what you want." })).toHaveCount(0);
  });

  test("with no saved attempts, the past attempts panel shows its empty state", async ({ page }) => {
    await clearAttempts(page);
    await page.goto(ROUTE);
    await expect(attempts(page).getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expect(attempts(page).locator("details")).toHaveCount(0);
  });

  test("the back link returns to the Writing studio", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("link", { name: "← Writing", exact: true }).click();
    await expect(page).toHaveURL(/\/create\/studio\/writing$/);
    await expectHealthy(page, problems);
  });
});
