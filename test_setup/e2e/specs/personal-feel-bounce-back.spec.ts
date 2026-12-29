import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/feel/bounce-back (Bounce back: keep the lesson, drop the rest, try again).
// Saves fake entries only. Nothing here calls an AI model: the page says "not sent to any AI".
// Each test gets its own unique tag, so entries left by other tests or earlier runs never match.
const MINE = "I set my alarm for the wrong time.";
const NOT_MINE = "The bus route changed without notice.";
const NEXT = "Set two alarms tonight.";

function fakeEntry(label: string) {
  const tag = `E2E fake bounce ${label} ${Date.now()}`;
  return { tag, happened: `${tag}: I missed the bus and arrived late to the team lunch.`, outcome: `${tag} outcome: both alarms worked.` };
}

test.describe("/personal/feel/bounce-back", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e248");
  });

  test("the page loads with its heading, form and both entry lists", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/bounce-back");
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

  test("Save and try it stays disabled until the required questions are filled", async ({ page }) => {
    const { happened } = fakeEntry("required");
    await page.goto("/personal/feel/bounce-back");
    const save = page.getByRole("button", { name: "Save and try it" });
    await expect(save).toBeDisabled();
    await page.getByLabel(/What happened\?/).fill(happened);
    await expect(save).toBeDisabled();
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await expect(save).toBeEnabled();
  });

  test("saving a fake bounce-back adds it to To try", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened } = fakeEntry("save");
    await page.goto("/personal/feel/bounce-back");
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/What was mine\?/).fill(MINE);
    await page.getByLabel(/What was not mine\?/).fill(NOT_MINE);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();

    await expect(page.getByRole("status")).toHaveText("Saved. Come back when you have tried your small step.");
    const aside = page.getByRole("complementary", { name: "Your entries" });
    const entry = aside.locator("details").filter({ hasText: tag }).first();
    await expect(entry).toBeVisible();
    await expect(entry).toHaveAttribute("open", "");
    await expect(entry).toContainText(MINE);
    await expect(entry).toContainText(NOT_MINE);
    await expect(entry.getByRole("button", { name: "I tried it" })).toBeVisible();
    // The form is cleared after saving.
    await expect(page.getByLabel(/What happened\?/)).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("I tried it moves the entry to What I came back from with the outcome", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened, outcome } = fakeEntry("tried");
    await page.goto("/personal/feel/bounce-back");
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved. Come back when you have tried your small step.");

    const aside = page.getByRole("complementary", { name: "Your entries" });
    const entry = aside.locator("details").filter({ hasText: tag }).first();
    await entry.getByLabel(/How did it go\?/).fill(outcome);
    await entry.getByRole("button", { name: "I tried it" }).click();

    await expect(page.getByRole("status")).toHaveText("You tried. That counts, however it went.");
    const done = aside.locator("details").filter({ hasText: tag }).first();
    await expect(done).toBeVisible();
    if (!(await done.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await done.locator("summary").click();
    }
    await expect(done).toContainText("How it went:");
    await expect(done).toContainText(outcome);
    await expect(done.getByRole("button", { name: "I tried it" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Delete takes two taps and removes the fake entry", async ({ page }) => {
    const problems = watchPage(page);
    const { tag, happened } = fakeEntry("delete");
    await page.goto("/personal/feel/bounce-back");
    await page.getByLabel(/What happened\?/).fill(happened);
    await page.getByLabel(/One small thing to try next/).fill(NEXT);
    await page.getByRole("button", { name: "Save and try it" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved. Come back when you have tried your small step.");

    const aside = page.getByRole("complementary", { name: "Your entries" });
    const entry = aside.locator("details").filter({ hasText: tag }).first();
    await expect(entry).toBeVisible();
    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await entry.getByRole("button", { name: "Tap again to delete this entry" }).click();

    await expect(page.getByRole("status")).toHaveText("Deleted.");
    await expect(aside.locator("details").filter({ hasText: tag })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the page content shows no AI-generating control", async ({ page }) => {
    await page.goto("/personal/feel/bounce-back");
    // The sidebar (inside main) has "Pin ..." buttons, so only the page's own form and entries panel are checked.
    await expect(page.getByRole("heading", { level: 1, name: "Bounce back" })).toBeVisible();
    const content = page.locator("form, aside[aria-label='Your entries']");
    await expect(content.getByRole("button", { name: /generate|ask|send|coach|explain/i })).toHaveCount(0);
  });
});
