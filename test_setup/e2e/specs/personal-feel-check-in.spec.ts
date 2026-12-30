import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** A visible chip. Its label wraps a screen-reader-only radio, so the label is what a user clicks. */
const chip = (page: Page, text: string) => page.locator("label").filter({ hasText: new RegExp(`^${text}$`) });

test.describe("/personal/feel/check-in", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e249");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/check-in");
    await expect(page.getByRole("heading", { name: "Emotion Check-in", level: 1 })).toBeVisible();
    await expect(page.getByText("Name what you feel. About 1 minute.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("choosing a feeling family shows its words, strength and the save button", async ({ page }) => {
    await page.goto("/personal/feel/check-in");
    const save = page.getByRole("button", { name: "Save check-in", exact: true });
    await expect(save).toBeDisabled();

    await chip(page, "Calm").click();
    await expect(page.getByText("Which word fits best?")).toBeVisible();
    for (const word of ["Peaceful", "Settled", "Safe", "Rested", "Curious"]) {
      await expect(chip(page, word)).toBeVisible();
    }
    await expect(page.getByText("How strong is it?")).toBeVisible();
    for (const label of ["Very mild", "Mild", "Medium", "Strong", "Very strong"]) {
      await expect(chip(page, label)).toBeVisible();
    }
    await expect(save).toBeDisabled();

    await chip(page, "Peaceful").click();
    await expect(save).toBeEnabled();
  });

  test("saving a check-in shows the confirmation, a matched action and the new entry", async ({ page }) => {
    await page.goto("/personal/feel/check-in");
    await chip(page, "Calm").click();
    await chip(page, "Peaceful").click();
    await chip(page, "Medium").click();
    await page.getByLabel("What set it off?").fill("A quiet morning with fake test data");
    await page.getByRole("button", { name: "Rest", exact: true }).click();
    await expect(page.getByRole("button", { name: "Rest", exact: true })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "Save check-in", exact: true }).click();

    await expect(page.getByRole("status").filter({ hasText: "Saved. Well done for noticing." })).toBeVisible();
    const aside = page.getByRole("complementary", { name: "Past check-ins" });
    await expect(aside.getByText(/· Peaceful/).first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Something to try now" })).toBeVisible();
    await expect(page.getByText("When you are done: how strong is it now?")).toBeVisible();
  });

  test("the save line says what will be saved, and the last check-in can be repeated in one tap", async ({ page }) => {
    await page.goto("/personal/feel/check-in");
    await chip(page, "Calm").click();
    await chip(page, "Peaceful").click();
    await expect(page.locator("#save-hint")).toHaveText("Saving: Calm, Peaceful, medium.");
    await page.getByRole("button", { name: "Save check-in", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved. Well done for noticing." })).toBeVisible();

    const aside = page.getByRole("complementary", { name: "Past check-ins" });
    await expect(aside.getByText(/saved · \d+ in the last 7 days/)).toBeVisible();

    const repeat = page.getByRole("button", { name: "Same as last time: Peaceful, medium" });
    await expect(repeat).toBeVisible();
    await repeat.click();
    await expect(page.getByRole("button", { name: "Save check-in", exact: true })).toBeEnabled();
    await expect(page.locator("#save-hint")).toHaveText("Saving: Calm, Peaceful, medium.");
  });

  test("a saved check-in opens with its details and can be deleted after a second tap", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/check-in");
    await chip(page, "Calm").click();
    await chip(page, "Peaceful").click();
    await chip(page, "Mild").click();
    await page.getByLabel("What set it off?").fill("Fake delete test entry");
    await page.getByRole("button", { name: "Save check-in", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved. Well done for noticing." })).toBeVisible();

    const aside = page.getByRole("complementary", { name: "Past check-ins" });
    const entry = aside.locator("details").filter({ hasText: "Fake delete test entry" }).first();
    await entry.locator("summary").click();
    await expect(entry.getByText("Fake delete test entry")).toBeVisible();

    await entry.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(entry.getByRole("button", { name: "Tap again to delete “Peaceful”" })).toBeVisible();
    await entry.getByRole("button", { name: "Tap again to delete “Peaceful”" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Deleted." })).toBeVisible();
    await expect(aside.locator("details").filter({ hasText: "Fake delete test entry" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the help section and the safety note are shown in the right places", async ({ page }) => {
    await page.goto("/personal/feel/check-in");
    await expect(page.getByText("I need help now")).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "You matter" })).toHaveCount(0);
    await expect(page.getByText("Check-ins are saved to your account and are not sent to any AI.")).toBeVisible();
  });
});
