import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-science-hypothesis";
const FAKE_ATTEMPT = "E2E fake hypothesis: if plants get more light, then they grow taller";
const FAKE_MARK = "E2E fake hypothesis";
const STARTERS = [
  "Bread goes mouldy faster in some places.",
  "Your phone battery drains faster on some days.",
  "One window fogs up and another does not.",
  "Ice melts faster in one glass.",
  "You sleep worse after some evenings.",
];

/** Opens the page and removes leftover fake attempts from earlier runs, so the list starts clean. */
async function openPage(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await page.waitForLoadState("networkidle");
  const past = page.getByRole("complementary", { name: "Past attempts" });
  await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
  // Match only the <summary> of each entry; the hidden response text would count the same entry twice.
  const entries = past.locator("summary").filter({ hasText: FAKE_MARK });
  const leftover = await entries.count();
  for (let i = 0; i < Math.min(leftover, 5); i++) {
    await entries.first().click();
    await past.getByRole("button", { name: "Delete" }).click();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entries).toHaveCount(leftover - i - 1);
  }
}

test.describe("/gym/x/studio-science-hypothesis", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e154");
  });

  test("the page loads and shows its heading, blurb and a back link to Science", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("heading", { name: "Hypothesis maker", level: 1 })).toBeVisible();
    await expect(page.getByText("Turn a wondering into a testable claim.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: /Science and technology/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows a starter task and Another task moves to a different starter", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    const task = page.getByRole("region", { name: "Your task" });
    const first = await task.locator("p").first().innerText();
    expect(STARTERS).toContain(first);
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task.locator("p").first()).not.toHaveText(first);
    await expect(task.locator("p").first()).toHaveText(new RegExp(STARTERS.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")));
    await expectHealthy(page, problems);
  });

  test("shows the text attempt box with no photo input", async ({ page }) => {
    await openPage(page);
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expect(page.getByLabel(/Photo of your work/)).toHaveCount(0);
  });

  test("AI buttons are shown and enabled once an attempt is written, but are not clicked", async ({ page }) => {
    await openPage(page);
    // "New AI task" and "Get AI feedback" call a model, so they are only checked, never clicked.
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("E2E fake hypothesis: check only");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });

  test("saves a fake attempt without AI, lists it, and deletes it after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await page.getByLabel("Your attempt").fill(FAKE_ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const past = page.getByRole("complementary", { name: "Past attempts" });
    await expect(past.locator("summary").filter({ hasText: FAKE_MARK })).toHaveCount(1);
    await past.locator("summary").filter({ hasText: FAKE_MARK }).click();
    await expect(past.getByRole("button", { name: "Delete" })).toBeVisible();

    await past.getByRole("button", { name: "Delete" }).click();
    await expect(past.getByRole("button", { name: /Tap again to delete/ })).toBeVisible();
    await past.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(past).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });

  test("a new account sees the empty past-attempts state", async ({ page }) => {
    const problems = watchPage(page);
    await openPage(page);
    await expect(page.getByRole("complementary", { name: "Past attempts" })).toContainText("Nothing saved yet.");
    await expectHealthy(page, problems);
  });
});
