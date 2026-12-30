import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/personal/brain-check-in";

/** Skips the word, digit-span and matching-speed parts, so only the reasoning part is scored. */
async function skipFirstThreeParts(page: Page): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Skip this part" }).click();
  }
}

/** Answers every reasoning puzzle with its first option, then the check-in is saved. */
async function completeReasoningPart(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (let i = 1; i <= 6; i++) {
    await expect(page.getByText(`Puzzle ${i} of 6`)).toBeVisible();
    // Puzzle options are list items with no links; the sidebar's list items all contain links.
    await page.getByRole("listitem").filter({ hasNot: page.getByRole("link") }).getByRole("button").first().click();
  }
}

test.describe("/personal/brain-check-in", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e243");
  });

  test("the page loads, shows its heading, and the rules open from a closed disclosure", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Brain check-in", level: 1 })).toBeVisible();
    await expect(page.getByText("About 5 minutes. Your own baseline, to compare before and after.")).toBeVisible();
    await expect(page.getByText("Four parts: word recall, digit span, matching speed and reasoning.")).toBeHidden();
    await page.getByText("How the check-in works").click();
    await expect(page.getByText("Four parts: word recall, digit span, matching speed and reasoning.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run shows the start button and the not-an-IQ-test note", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("button", { name: "Start your first check-in" })).toBeVisible();
    await expect(page.getByText("It is not IQ, and not a medical or diagnostic test.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("stopping early asks for a second tap and saves nothing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Start your first check-in" }).click();
    await expect(page.getByRole("heading", { name: "Part 1 of 4: Word recall" })).toBeVisible();
    await page.getByRole("button", { name: "Stop check-in" }).click();
    await expect(page.getByRole("button", { name: "Tap again to stop. Nothing is saved." })).toBeVisible();
    await page.getByRole("button", { name: "Tap again to stop. Nothing is saved." }).click();
    await expect(page.getByRole("button", { name: /Start (your first|a new) check-in/ })).toBeVisible();
    await expect(page.getByText("Check-in saved.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("skipping all four parts says nothing was saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: /Start (your first|a new) check-in/ }).click();
    await skipFirstThreeParts(page);
    await page.getByRole("button", { name: "Skip this part" }).click();
    await expect(page.getByText("All parts were skipped, so nothing was saved.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("word recall: after the words are shown, typed answers move on to digit span", async ({ page }) => {
    test.setTimeout(90_000);
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: /Start (your first|a new) check-in/ }).click();
    await page.getByRole("button", { name: "Show the words" }).click();
    const recall = page.getByRole("textbox", { name: /Type every word you remember/ });
    await expect(recall).toBeVisible({ timeout: 60_000 });
    await recall.fill("apple river\nlantern");
    await page.getByRole("button", { name: "I am done" }).click();
    await expect(page.getByRole("heading", { name: "Part 2 of 4: Digit span" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("completing the reasoning part saves a check-in and shows the latest scores", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: /Start (your first|a new) check-in/ }).click();
    await skipFirstThreeParts(page);
    await completeReasoningPart(page);
    await expect(page.getByText("Check-in saved. Your results are below.")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Latest scores,/ })).toBeVisible();
    await expect(page.getByText("This is not IQ, and not a medical or diagnostic test.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the history can be deleted after confirming", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    // Make sure there is at least one check-in to delete.
    if (await page.getByRole("button", { name: "Start your first check-in" }).isVisible()) {
      await page.getByRole("button", { name: "Start your first check-in" }).click();
      await skipFirstThreeParts(page);
      await completeReasoningPart(page);
      await expect(page.getByText("Check-in saved. Your results are below.")).toBeVisible();
      await page.reload();
    }
    await page.getByText(/^History \(/).click();
    await page.getByRole("button", { name: "Delete history" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText("Delete your Brain check-in history?")).toBeVisible();
    await dialog.getByRole("button", { name: "Delete history" }).click();
    await expect(page.getByRole("button", { name: "Start your first check-in" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
