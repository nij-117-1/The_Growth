import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/feel/bounce-back (Bounce back: keep the lesson, drop the rest, try again).
// Saves fake entries only. Nothing here calls an AI model: the page says "not sent to any AI".
// Each test gets its own unique tag, so entries left by other tests or earlier runs never match.
// The newest open entry shows in "Your next step" at the top; older open entries and tried ones are in "Your entries".
const MINE = "I set my alarm for the wrong time.";
const NOT_MINE = "The bus route changed without notice.";
const NEXT = "Set two alarms tonight.";

function fakeEntry(label: string) {
  const tag = `E2E fake bounce ${label} ${Date.now()}`;
  return { tag, happened: `${tag}: I missed the bus and arrived late to the team lunch.`, outcome: `${tag} outcome: both alarms worked.` };
}

/** The entry with this tag, whether it is the next step at the top or in the entries list. */
function entryFor(page: Page, tag: string) {
  return page.locator("section[aria-labelledby='next-step'], aside[aria-label='Your entries'] details").filter({ hasText: tag }).first();
}

/** Opens the page and waits for it to settle, so typed text reaches the form before the first save. */
async function openBounceBack(page: Page) {
  await page.goto("/personal/feel/bounce-back");
  await page.waitForLoadState("networkidle");
}

test.describe("/personal/feel/bounce-back", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e248");
  });

  test("the page loads with its heading, form and both entry lists", async ({ page }) => {
    const problems = watchPage(page);
    await openBounceBack(page);
    await expect(page.getByRole("heading", { level: 1, name: "Bounce back" })).toBeVisible();
    await expect(page.getByText("When something went wrong. Four questions, about 5 minutes.")).toBeVisible();
    await expect(page.getByLabel(/What happened\?/)).toBeVisible();
    await expect(page.getByLabel(/What was mine\?/)).toBeVisible();
    await expect(page.getByLabel(/What was not mine\?/)).toBeVisible();
    await expect(page.getByLabel(/One small thing to try next/)).toBeVisible();
    const aside = page.getByRole("complementary", { name: "Your entries" });
    await expect(aside.getByRole("heading", { name: "To try" })).toBeVisible();
    await expect(aside.getByRole("heading", { name: "What I came back from" })).toBeVisible();
    await expect(page.getByText("Saved to your account and not sent to any AI.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Save and try it stays disabled until the required questions are filled, and says what is missing", async ({ page }) => {
    const { happened } = fakeEntry("required");
    await openBounceBack(page);
    const save = page.getByRole("button", { name: "Save and try it" });
    await expect(save).toBeDisabled();
    await expect(page.getByText("To save, add what happened and one small thing to try next.")).toBeVisible();
    await page.getByLabel(/What happened\?/).fill(happened);
    await expect(save).toBeDisabled();
    await expect(page.getByText("To save, add one small thing to try next.")).toBeVisible();
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await expect(save).toBeEnabled();
    await expect(page.getByText("To save, add")).toHaveCount(0);
  });

  test("saving a fake bounce-back makes it the next step", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened } = fakeEntry("save");
    await openBounceBack(page);
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/What was mine\?/).fill(MINE);
    await page.getByLabel(/What was not mine\?/).fill(NOT_MINE);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();

    await expect(page.locator("p[role='status']")).toHaveText("Saved. Come back when you have tried your small step.", { timeout: 30_000 });
    const step = page.getByRole("region", { name: "Your next step" });
    await expect(step).toContainText(NEXT);
    await expect(step).toContainText(tag);
    await expect(step).toContainText(MINE);
    await expect(step).toContainText(NOT_MINE);
    await expect(step.getByRole("button", { name: "I tried it" })).toBeVisible();
    // The form is cleared after saving.
    await expect(page.getByLabel(/What happened\?/)).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("I tried it moves the entry to What I came back from with the outcome", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened, outcome } = fakeEntry("tried");
    await openBounceBack(page);
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();
    await expect(page.locator("p[role='status']")).toHaveText("Saved. Come back when you have tried your small step.", { timeout: 30_000 });

    const step = page.getByRole("region", { name: "Your next step" });
    await expect(step).toContainText(tag);
    await step.getByLabel(/How did it go\?/).fill(outcome);
    await step.getByRole("button", { name: "I tried it" }).click();

    await expect(page.locator("p[role='status']")).toHaveText("You tried. That counts, however it went.", { timeout: 30_000 });
    const aside = page.getByRole("complementary", { name: "Your entries" });
    const done = aside.locator("details").filter({ hasText: tag }).first();
    await expect(done).toBeVisible();
    if (!(await done.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await done.locator("summary").click();
    }
    await expect(done).toContainText("How it went");
    await expect(done).toContainText(outcome);
    await expect(done.getByRole("button", { name: "I tried it" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Delete takes two taps and removes the fake entry", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened } = fakeEntry("delete");
    await openBounceBack(page);
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();
    await expect(page.locator("p[role='status']")).toHaveText("Saved. Come back when you have tried your small step.", { timeout: 30_000 });

    const entry = entryFor(page, tag);
    await expect(entry).toBeVisible();
    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await entry.getByRole("button", { name: "Tap again to delete this entry" }).click();

    await expect(page.locator("p[role='status']")).toHaveText("Deleted.", { timeout: 30_000 });
    await expect(entryFor(page, tag)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the page content shows no AI-generating control", async ({ page }) => {
    await openBounceBack(page);
    // The sidebar (inside main) has "Pin ..." buttons, so only the page's own form and entries panel are checked.
    await expect(page.getByRole("heading", { level: 1, name: "Bounce back" })).toBeVisible();
    const content = page.locator("form, aside[aria-label='Your entries'], section[aria-labelledby='next-step']");
    await expect(content.getByRole("button", { name: /generate|ask|send|coach|explain/i })).toHaveCount(0);
  });
});
