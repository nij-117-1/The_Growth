import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Fake goal and fake work titles only. The account is a seeded test user. */
const GOAL = "Teach a weekly maths club";
const WORK = "Ran a bake sale for the school club";
const WORK_EDITED = "Led a reading circle for Year 4";
const EMPTY_TEXT = "Nothing here yet. Small things count.";

/** Makes sure the account has a path. Creates one from a starter template (no AI) when it has none. */
async function ensurePath(page: Page): Promise<void> {
  await page.goto("/path/known");
  if (await page.getByRole("heading", { name: "First, set where you want to go" }).count()) {
    await page.goto("/path/map/new");
    await page.getByLabel("Your goal").fill(GOAL);
    await page.getByLabel("Your field").fill("Teaching");
    await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
    await expect(page).toHaveURL(/\/path\/map$/, { timeout: 20_000 });
    await openKnown(page);
  }
  await expect(page.getByRole("heading", { name: "Get known", exact: true })).toBeVisible({ timeout: 20_000 });
}

/** Deletes every piece of work on the fake account, using the app's two-tap delete. Keeps each test starting empty. */
async function clearWork(page: Page): Promise<void> {
  for (let i = 0; i < 50; i++) {
    const deletes = page.getByRole("button", { name: /^Delete / });
    if ((await deletes.count()) === 0) return;
    await deletes.first().click();
    await page.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Deleted / })).toBeVisible({ timeout: 20_000 });
  }
  throw new Error("Could not clear the test work after 50 attempts.");
}

/** Adds one piece of work through the dialog and waits for the saved message. */
async function addWork(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "Add your work", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Add your work", exact: true })).toBeVisible();
  await dialog.getByLabel(/^What did you do/).fill(title);
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: `Saved “${title}”.` })).toBeVisible({ timeout: 20_000 });
}

/** Opens the page and waits for the client to hydrate, so clicks are not lost before React is ready. */
async function openKnown(page: Page): Promise<void> {
  await page.goto(`/path/known`);
  await page.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => undefined);
}

/** Opens the collapsed ideas list, which sits under the next step. */
async function openIdeas(page: Page): Promise<void> {
  await page.getByText("All ideas, from small to big").click();
}

/** Opens the collapsed editor (About me, choose work, AI) under the one-page preview. */
async function openEditor(page: Page): Promise<void> {
  await page.getByText("Edit my profile, choose work, or draft with AI").click();
}

test.describe("/path/known", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e235");
    await ensurePath(page);
    await clearWork(page);
  });

  test.afterEach(async ({ page }) => {
    // Leave the fake account without work, even if an assertion failed part way through.
    await page.goto("/path/known").catch(() => undefined);
    await clearWork(page).catch(() => undefined);
  });

  test("the page loads on one screen with the work list, next step and one-page preview", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await expect(page.getByRole("heading", { name: "Get known", exact: true })).toBeVisible();
    await expect(page.getByText(GOAL, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Change" })).toHaveAttribute("href", "/path/map");
    await expect(page.getByRole("heading", { name: "My work (0)" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your next step" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your one page" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy profile", exact: true })).toBeVisible();
    // The old tabs are gone; the ideas and the profile editor are folded away.
    await expect(page.getByRole("tab")).toHaveCount(0);
    await page.getByText("Before you share: protect yourself and others").click();
    await expect(page.getByText("Good work shared honestly helps people find you.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows when there is no work yet", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your next step" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding work shows it in My work and in the one-page preview", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await addWork(page, WORK);
    await expect(page.getByRole("heading", { name: WORK, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "My work (1)" })).toBeVisible();
    await expect(page.getByText(EMPTY_TEXT)).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Profile preview" })).toContainText(WORK);
    await expectHealthy(page, problems);
  });

  test("editing work prefills the dialog, and delete needs a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await addWork(page, WORK);

    await page.getByRole("button", { name: `Edit ${WORK}` }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Edit your work", exact: true })).toBeVisible();
    await expect(dialog.getByLabel(/^What did you do/)).toHaveValue(WORK);
    await dialog.getByLabel(/^What did you do/).fill(WORK_EDITED);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: `Saved “${WORK_EDITED}”.` })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: WORK_EDITED, exact: true })).toBeVisible();

    // First tap only asks for confirmation; the item stays.
    await page.getByRole("button", { name: `Delete ${WORK_EDITED}` }).click();
    await expect(page.getByRole("button", { name: `Tap again to delete “${WORK_EDITED}”` })).toBeVisible();
    await expect(page.getByRole("heading", { name: WORK_EDITED, exact: true })).toBeVisible();
    await page.getByRole("button", { name: `Tap again to delete “${WORK_EDITED}”` }).click();
    await expect(page.getByRole("status").filter({ hasText: `Deleted “${WORK_EDITED}”.` })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(EMPTY_TEXT)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("I did this on an idea adds it, and the idea is then marked Done", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await openIdeas(page);
    const firstIdea = page.locator("details ol > li").first();
    await expect(firstIdea.getByText(/^Step 1 ·/)).toBeVisible();
    const title = (await firstIdea.locator("h3").innerText()).trim();

    await page.getByRole("button", { name: `I did this: ${title}`, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel(/^What did you do/)).toHaveValue(title);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: `Saved “${title}”.` })).toBeVisible({ timeout: 20_000 });

    await expect(firstIdea.getByText("✓ Done")).toBeVisible();
    await expect(page.getByRole("button", { name: `Add again: ${title}`, exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the next step's I did this button opens the form with that idea", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    const card = page.locator("section[aria-labelledby='known-next']");
    const title = (await card.locator("p.font-medium").first().innerText()).trim();
    await card.getByRole("button", { name: "I did this", exact: true }).click();
    await expect(page.getByRole("dialog").getByLabel(/^What did you do/)).toHaveValue(title);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expectHealthy(page, problems);
  });

  test("the profile saves name and About me, shows them on the page, and downloads the .md file", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await addWork(page, WORK);
    await openEditor(page);

    await expect(page.getByRole("heading", { name: "Choose your work (1 of 1)" })).toBeVisible();
    await page.getByLabel(/^Name to show/).fill("Sam Example");
    await page.getByLabel(/^About me/).fill("I run a small maths club and like making things clear.");
    await page.getByRole("button", { name: "Save for next time", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Name and About me saved." })).toBeVisible({ timeout: 20_000 });

    const preview = page.getByRole("region", { name: "Profile preview" });
    await expect(preview).toContainText("Sam Example");
    await expect(preview).toContainText(WORK);
    await expect(page.getByRole("button", { name: "Copy profile", exact: true })).toBeVisible();

    // Untick the work: it leaves the profile preview.
    await page.getByRole("checkbox").first().uncheck();
    await expect(page.getByRole("heading", { name: "Choose your work (0 of 1)" })).toBeVisible();
    await expect(preview).not.toContainText(WORK);

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download (.md)", exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^my-profile-\d{4}-\d{2}-\d{2}\.md$/);
    await expect(page.getByRole("status").filter({ hasText: "Profile downloaded." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the AI help is shown as set up, and its buttons are enabled, without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await openKnown(page);
    await addWork(page, WORK);
    await openEditor(page);

    await expect(page.getByRole("heading", { name: /Help me write it \(optional AI\)/ })).toBeVisible();
    // Not exercised: "Draft a short bio" and "Draft a post" send the ticked work to the AI model.
    await expect(page.getByRole("button", { name: "Draft a short bio", exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Draft a post", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
