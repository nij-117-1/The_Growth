import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-art-perspective";
const HISTORY = (page: Page) => page.getByRole("complementary", { name: "Past attempts" });
const TASK = (page: Page) => page.getByRole("region", { name: "Your task" });
const EMPTY_HISTORY = "Nothing saved yet. Your first attempt will appear here.";

/** Deletes one saved attempt from Past attempts using the two-tap confirm. */
async function deleteRow(page: Page, row: Locator): Promise<void> {
  const before = await HISTORY(page).locator("details").count();
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Delete", exact: true }).click();
  await row.getByRole("button", { name: /^Tap again to delete/ }).click();
  await expect(HISTORY(page).locator("details")).toHaveCount(before - 1);
}

/** Removes leftover attempts from earlier E2E runs so the list starts clean. */
async function clearE2EAttempts(page: Page): Promise<void> {
  for (let i = 0; i < 50; i++) {
    const rows = HISTORY(page).locator("details").filter({ hasText: "E2E fake attempt" });
    if ((await rows.count()) === 0) return;
    await deleteRow(page, rows.first());
  }
}

test.describe("/gym/x/studio-art-perspective", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e128");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Perspective drills", level: 1 })).toBeVisible();
    await expect(page.getByText("Make flat paper look deep.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the first task, a back link to its studio, and the attempt fields", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(TASK(page).getByText("Draw a road with poles going to one vanishing point.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Drawing and art" })).toHaveAttribute("href", "/create/studio/art");
    await expect(page.getByLabel("Your attempt", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Photo of your work", { exact: false })).toBeVisible();
  });

  test("Another task swaps the task text for the next starter", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Another task", exact: true }).click();
    await expect(TASK(page).getByText("Draw your room in one-point perspective.")).toBeVisible();
    await expect(TASK(page).getByText("Draw a road with poles going to one vanishing point.")).toHaveCount(0);
  });

  test("empty state: no attempts yet and submit is disabled until there is text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await clearE2EAttempts(page);
    await expect(HISTORY(page).getByText(EMPTY_HISTORY)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save only", exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("saves a fake attempt with Save only and lists it under Past attempts", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `E2E ${Date.now()}`;
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt", { exact: true }).fill(`${tag} two vanishing points on a street`);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const row = HISTORY(page).locator("details").filter({ hasText: tag });
    await expect(row).toHaveCount(1);
    await deleteRow(page, row);
    await expectHealthy(page, problems);
  });

  test("deletes a saved attempt after a second tap to confirm", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `E2E ${Date.now()} boxes`;
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt", { exact: true }).fill(`${tag} above the horizon line`);
    await page.getByRole("button", { name: "Save only", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    const row = HISTORY(page).locator("details").filter({ hasText: tag });
    await expect(row).toHaveCount(1);
    await deleteRow(page, row);
    await expect(row).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("AI controls are visible and enabled but not exercised", async ({ page }) => {
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt", { exact: true }).fill("E2E fake attempt: sketch of a room");
    await expect(page.getByRole("button", { name: "Get AI feedback", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task", exact: true })).toBeEnabled();
  });
});
