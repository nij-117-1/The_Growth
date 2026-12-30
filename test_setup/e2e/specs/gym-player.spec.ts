import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The shared exercise screen (/gym/x/[id]). Only "Save only" is used here, so no AI call is made.
const EXERCISE = "/gym/x/create-challenge";
const FAKE = "E2E fake attempt: a short note about a key";
const FAKE_MARK = "E2E fake attempt";

/** Opens the page and removes only this spec's fake entries, so the counts below are exact. */
async function openClean(page: Page) {
  await page.goto(EXERCISE);
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  for (let left = await past.getByText(FAKE_MARK).count(); left > 0; left--) {
    await past.getByText(FAKE_MARK).first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(left - 1, { timeout: 10_000 });
  }
  return past;
}

test.describe("/gym/x/[id] shared exercise screen", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e107");
  });

  test("Save only shows a visible Saved. confirmation", async ({ page }) => {
    const problems = watchPage(page);
    const past = await openClean(page);
    await page.getByLabel("Your attempt").fill(FAKE);
    await page.getByRole("button", { name: "Save only" }).click();
    const status = page.getByRole("status").filter({ hasText: "Saved." });
    await expect(status).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    // Clean up the fake attempt again.
    await past.getByText(FAKE_MARK).click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Another task keeps the typed attempt and says it was for the previous task", async ({ page }) => {
    const problems = watchPage(page);
    await openClean(page);
    const attempt = page.getByLabel("Your attempt");
    await attempt.fill(FAKE);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(page.getByRole("region", { name: "Attempt from an earlier task" })).toBeVisible();
    await expect(attempt).toHaveValue(FAKE);
    // Clearing takes two taps, so a stray click does not wipe the text.
    await page.getByRole("button", { name: "Clear attempt" }).click();
    await expect(page.getByRole("button", { name: "Tap again to clear" })).toBeVisible();
    await page.getByRole("button", { name: "Tap again to clear" }).click();
    await expect(attempt).toHaveValue("");
    await expect(page.getByRole("region", { name: "Attempt from an earlier task" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Save only stays to the left of Get AI feedback", async ({ page }) => {
    await openClean(page);
    await page.getByLabel("Your attempt").fill(FAKE);
    const save = await page.getByRole("button", { name: "Save only" }).boundingBox();
    const ai = await page.getByRole("button", { name: "Get AI feedback", exact: true }).boundingBox();
    expect(save && ai && save.x < ai.x).toBe(true);
  });
});
