import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FAKE_ATTEMPT = "E2E fake attempt: a six word story about a key";
const FAKE_MARK = "· E2E fake attempt";

/** Opens the page and waits for the saved attempts to load, then removes only this spec's fake entries. */
async function openPage(page: Page): Promise<void> {
  await page.goto("/gym/x/create-challenge");
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  const leftover = await past.getByText(FAKE_MARK).count();
  for (let i = 0; i < Math.min(leftover, 5); i++) {
    await past.getByText(FAKE_MARK).first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(leftover - i - 1);
  }
}

test.describe("/gym/x/create-challenge", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e107");
  });

  test("shows an empty past-attempts list for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("heading", { name: "Creative Challenge", level: 1 })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });

  test("shows the first starter task and cycles to the next with Another task", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText("Write a story in exactly six words about a lost key.");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Draw a chair using no more than five lines.");
    await expectHealthy(page, problems);
  });

  test("shows the field, attempt and optional photo inputs", async ({ page }) => {
    await openPage(page);
    await expect(page.getByLabel("Your field")).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
  });

  test("shows the AI buttons as available without calling a model", async ({ page }) => {
    await openPage(page);
    // "New AI task" and "Get AI feedback" call a model, so they are only checked, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await page.getByLabel("Your attempt").fill("E2E fake attempt text");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });

  test("saves a fake attempt without AI, lists it, and deletes it", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await page.getByLabel("Your field").fill("pottery");
    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const past = page.getByRole("complementary", { name: "Past attempts" });
    await past.getByText(FAKE_MARK).click();
    await expect(past.getByRole("button", { name: "Delete" })).toBeVisible();

    await past.getByRole("button", { name: "Delete" }).click();
    await expect(past.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });
});
