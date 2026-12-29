import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-making-crafts";
const STARTERS = [
  "Fold a box that holds your keys.",
  "Braid three strands into a bookmark.",
  "Make a card with a moving part.",
  "Turn a jar into a lantern (use a battery light).",
  "Bind eight folded sheets into a notebook.",
];
const FAKE_ATTEMPT = "E2E fake attempt: a paper box folded from one sheet";
const FAKE_MARK = "· E2E fake attempt";

/** Opens the page and removes any leftover fake entries from earlier runs, so each test starts clean. */
async function openPage(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await expect(page.getByRole("heading", { level: 1, name: "Crafts" })).toBeVisible();
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  for (let i = 0; i < 5; i++) {
    const before = await past.getByText(FAKE_MARK).count();
    if (before === 0) break;
    await past.getByText(FAKE_MARK).first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past.getByText(FAKE_MARK)).toHaveCount(before - 1);
  }
}

test.describe("/gym/x/studio-making-crafts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e138");
  });

  test("the page loads and shows the Crafts heading, blurb and length", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByText("Make something small by hand.", { exact: false })).toBeVisible();
    await expect(page.getByText("About 30 minutes.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run past attempts list is empty", async ({ page }) => {
    await openPage(page);
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toContainText("Nothing saved yet.");
  });

  test("a starter task is shown and Another task changes it to a different starter", async ({ page }) => {
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    const before = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(before);

    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(before);
    const after = (await task.locator("p").first().innerText()).trim();
    expect(STARTERS).toContain(after);
  });

  test("the attempt box and photo input are offered, with no field box, and submit needs something to send", async ({ page }) => {
    await openPage(page);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();

    await page.getByLabel("Your attempt").fill("E2E fake attempt text");
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
    // The AI buttons call a model, so they are only checked for being enabled, never clicked.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
  });

  test("saves a fake attempt without AI, lists it, and deletes it", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const past = page.getByRole("complementary", { name: "Past attempts" });
    await past.getByText(FAKE_MARK).click();
    await expect(past.getByText(FAKE_ATTEMPT)).toBeVisible();

    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });
});
