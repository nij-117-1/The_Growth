import { expect, test, type Page } from "@playwright/test";
import { TEST_PASSWORD } from "../support/constants.mjs";
import { expectHealthy, watchPage } from "../support/health";

const WEEK_LINE = /Week of (\d{1,2} [A-Z][a-z]{2} \d{4})\. Private/;
const SAVE = /^(Save review|Update review)$/;

/**
 * Same steps as support/session.ts signIn, with a longer wait: a shared QA server under load can take
 * about 20 seconds to finish the first sign-in and the dashboard redirect.
 */
async function signInPatient(page: Page, username: string) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 90_000 });
}

/**
 * Opens a page and waits until React has hydrated its save button, so clicks and typing reach the
 * live form. React tags each element it has hydrated with its own properties.
 */
async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => {
    const button = document.querySelector("form button[type=submit]");
    return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
}

test.describe("/personal/review", () => {
  // Each test signs in and loads two or three pages; allow for a busy QA server.
  test.setTimeout(180_000);

  test.beforeEach(async ({ page }) => {
    await signInPatient(page, "e2e267");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await open(page, "/personal/review");
    await expect(page.getByRole("heading", { name: "Weekly Review", level: 1 })).toBeVisible();
    await expect(page.getByText(WEEK_LINE)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the This week and Last week tabs switch the reviewed week", async ({ page }) => {
    await open(page, "/personal/review");
    const thisWeek = page.getByRole("link", { name: "This week" });
    const lastWeek = page.getByRole("link", { name: "Last week" });
    await expect(thisWeek).toHaveAttribute("aria-current", "page");

    const thisDate = (await page.getByText(WEEK_LINE).textContent())?.match(WEEK_LINE)?.[1];
    await lastWeek.click();
    await expect(page).toHaveURL(/\/personal\/review\?week=last/);
    await expect(lastWeek).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(WEEK_LINE)).not.toContainText(thisDate ?? "");

    await thisWeek.click();
    await expect(page).toHaveURL(/\/personal\/review\?week=this/);
    await expect(thisWeek).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(WEEK_LINE)).toContainText(thisDate ?? "");
  });

  test("the three questions save and keep their text after a reload", async ({ page }) => {
    await open(page, "/personal/review?week=this");
    await page.getByLabel("What went well?").fill("Fake test: practised three short talks");
    await page.getByLabel("What got in the way?").fill("Fake test: a late call moved study to evening");
    await page.getByLabel("One change for next week").fill("Fake test: study for 20 minutes before work");
    await page.getByRole("button", { name: SAVE }).click();
    await expect(page.getByText("Weekly review saved.")).toBeVisible();

    await open(page, "/personal/review?week=this");
    await expect(page.getByLabel("What went well?")).toHaveValue("Fake test: practised three short talks");
    await expect(page.getByLabel("What got in the way?")).toHaveValue("Fake test: a late call moved study to evening");
    await expect(page.getByLabel("One change for next week")).toHaveValue("Fake test: study for 20 minutes before work");
    await expect(page.getByRole("button", { name: "Update review" })).toBeVisible();
  });

  test("the recap panel lists the week's activity sections", async ({ page }) => {
    await open(page, "/personal/review?week=this");
    const recap = page.getByRole("region", { name: "What happened this week" });
    await expect(recap).toBeVisible();
    await expect(recap.getByRole("link", { name: "Mind Gym" })).toBeVisible();
    await expect(recap.getByText(/Days practised: \d+ of 7|Could not load/)).toBeVisible();
    await expect(recap.getByRole("link", { name: "Milestones achieved" })).toBeVisible();
    await expect(recap.getByRole("link", { name: "Goals and promises completed" })).toBeVisible();
  });

  test("a review saved for last week can be opened and deleted from Earlier weeks", async ({ page }) => {
    await open(page, "/personal/review?week=last");
    const lastDate = (await page.getByText(WEEK_LINE).textContent())?.match(WEEK_LINE)?.[1] ?? "";
    await page.getByLabel("What went well?").fill("Fake test: last week's walk every morning");
    await page.getByRole("button", { name: SAVE }).click();
    await expect(page.getByText("Weekly review saved.")).toBeVisible({ timeout: 30_000 });

    await open(page, "/personal/review?week=this");
    const earlier = page.getByRole("region", { name: "Earlier weeks" });
    const entry = earlier.locator("details", { hasText: `Week of ${lastDate}` });
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry.getByText("Fake test: last week's walk every morning")).toBeVisible();

    const remove = entry.getByRole("button", { name: "Delete" });
    await remove.click();
    await expect(entry.getByRole("button", { name: `Tap again to delete week of ${lastDate}` })).toBeVisible();
    await entry.getByRole("button", { name: `Tap again to delete week of ${lastDate}` }).click();
    await expect(earlier.locator("details", { hasText: `Week of ${lastDate}` })).toHaveCount(0, { timeout: 30_000 });
  });

  test("last week's chosen change is asked about this week, and the save state follows the text", async ({ page }) => {
    await open(page, "/personal/review?week=last");
    await page.getByLabel("One change for next week").fill("Fake test: read for ten minutes");
    await page.getByRole("button", { name: SAVE }).click();
    await expect(page.getByText("Weekly review saved.")).toBeVisible();

    await open(page, "/personal/review?week=this");
    await expect(page.getByRole("group", { name: "Did you do last week's change?" })).toBeVisible();
    // Pick an answer that differs from what is already saved, so the change is real.
    const choice = (await page.getByLabel("Partly").isChecked()) ? "Not yet" : "Partly";
    await page.getByText(choice, { exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Unsaved changes." })).toBeVisible();
    await page.getByLabel("What got in the way?").fill("Fake test: a late call");
    await page.getByRole("button", { name: SAVE }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible({ timeout: 30_000 });
    await open(page, "/personal/review?week=this");
    await expect(page.getByLabel(choice)).toBeChecked();
  });

  test("Save and Update controls are present and enabled, and no AI control is shown", async ({ page }) => {
    await open(page, "/personal/review?week=this");
    await expect(page.getByRole("button", { name: SAVE })).toBeEnabled();
    // Scoped to the review form and recap, not the sidebar (its pin buttons match "Tasks" and "Coach").
    // The form may also hold one-tap fact buttons, so only the save button and AI-style words are checked.
    const form = page.locator("form").filter({ has: page.getByLabel("What went well?") });
    await expect(form.getByRole("button", { name: SAVE })).toHaveCount(1);
    await expect(form.getByRole("button", { name: /generate|ask|send|coach|explain/i })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "What happened this week" }).getByRole("button")).toHaveCount(0);
  });
});
