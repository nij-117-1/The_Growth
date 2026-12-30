import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { TEST_PASSWORD } from "../support/constants.mjs";

// Fake data only. "Check Nutrients" calls an AI model, so it is never clicked with input;
// the only submit is the empty-input check, which returns before any request is sent.
const FAKE_FOODS = "Fakeberry porridge, 2 mock bananas";
const FAKE_GOAL = "Zorblax iron";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/**
 * Same sign-in as support/session.ts, but it waits for the login page to hydrate first. A click before
 * that submits the form natively and puts the password in the URL. (Shared helper left unchanged.)
 */
async function signInWhenReady(page: Page, username: string): Promise<void> {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: /sign in|log in/i }).click();
  // The QA server is shared and login can take a while under load ("Signing in..." stays on screen).
  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 });
}

test.describe("/personal/nutrition", () => {
  test.beforeEach(async ({ page }) => {
    await signInWhenReady(page, "e2e264");
  });

  test("the page loads and shows its heading, form fields and Check Nutrients button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await expect(page.getByRole("heading", { name: "Vitamin & Nutrition Checker", level: 1 })).toBeVisible();
    await expect(page.getByText("See what a meal or packaged food gives you", { exact: false })).toBeVisible();
    await expect(page.getByText("Label or food photo (optional)", { exact: false }).first()).toBeVisible();
    await expect(page.getByLabel("Or type the foods or label text")).toBeVisible();
    await expect(page.getByRole("button", { name: "Check Nutrients" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new visit shows the empty state with an example and no result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await expect(page.getByText("No nutrient check yet", { exact: true })).toBeVisible();
    await expect(page.getByText("1 cup cooked oats, 1 banana, 200 ml milk", { exact: false }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Summary", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Nutrients", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("clicking Check Nutrients with no photo and no foods shows the validation message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    // Wait for the page to hydrate first: a click before that submits the form natively and shows nothing.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Check Nutrients" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Add a photo or type the foods you want checked." })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a selected photo shows its name and can be removed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await page.locator("#nutrition_file").setInputFiles({
      name: "fake-label.png",
      mimeType: "image/png",
      buffer: PNG_1X1,
    });
    await expect(page.getByText("fake-label.png")).toBeVisible();
    await expect(page.getByRole("button", { name: "Choose a different file" })).toBeVisible();
    await page.getByRole("button", { name: "Remove selected file" }).click();
    await expect(page.getByText("fake-label.png")).toHaveCount(0);
    await expect(page.getByText("Choose an image")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typed foods and goal survive a reload, then reset clears them", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await page.getByLabel("Or type the foods or label text").fill(FAKE_FOODS);
    await page.getByLabel("Your goal (optional)").fill(FAKE_GOAL);
    // The draft is written after a 300 ms debounce. Wait until it is in storage; a status label is already on screen before that.
    await page.waitForFunction(
      (text) => (localStorage.getItem("tools.nutrition.v1.draft") ?? "").includes(text),
      FAKE_FOODS,
    );
    await page.reload();
    // Restored values appear only after hydration, so this waits for it (the QA server can be slow).
    await expect(page.getByLabel("Or type the foods or label text")).toHaveValue(FAKE_FOODS, { timeout: 30_000 });
    await expect(page.getByLabel("Your goal (optional)")).toHaveValue(FAKE_GOAL);
    // Clean up the saved draft so later tests start from an empty form.
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expect(page.getByLabel("Or type the foods or label text")).toHaveValue("");
    await expect(page.getByLabel("Your goal (optional)")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the Quantity and goal section shows a summary and can be collapsed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await page.waitForLoadState("networkidle"); // the section opens on desktop only after hydration
    const toggle = page.getByRole("button", { name: /Quantity and goal/ });
    await expect(toggle).toContainText("Nothing added");
    await expect(page.getByLabel("Quantity or serving (optional)")).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByLabel("Quantity or serving (optional)")).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("Your goal (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example chip fills an empty food box, and the chips go away once it has text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/nutrition");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Oats, banana and milk" }).click();
    await expect(page.getByLabel("Or type the foods or label text")).toHaveValue("1 cup cooked oats, 1 banana, 200 ml milk");
    await expect(page.getByRole("button", { name: "Oats, banana and milk" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("recent checks reopen a saved result, and clearing asks for a second tap", async ({ page }) => {
    const problems = watchPage(page);
    // Fake saved check only. Seeded before the page loads, in this test's own browser storage.
    const fakeCheck = {
      id: "e2e-fake-1",
      savedAt: "2026-12-30T08:00:00.000Z",
      label: "Fakeberry porridge",
      score: 3,
      result: {
        items_checked: ["Fakeberry porridge"],
        nutrients: [],
        vitamin_highlights: [],
        likely_gaps: [],
        cautions: [],
        summary: "Fake summary for the e2e check.",
        health_score: 3,
      },
    };
    await page.addInitScript((entries) => {
      localStorage.setItem("tools.nutrition.v1.history", JSON.stringify(entries));
    }, [fakeCheck]);
    await page.goto("/personal/nutrition");
    // The saved list appears only after hydration, so this waits for it.
    await expect(page.getByRole("heading", { name: "Recent checks" })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: /Fakeberry porridge/ }).click();
    await expect(page.getByText("Fake summary for the e2e check.")).toBeVisible();
    await page.getByRole("button", { name: "Clear history" }).click();
    await expect(page.getByRole("button", { name: "Confirm clear" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("button", { name: /Fakeberry porridge/ })).toBeVisible();
    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Confirm clear" }).click();
    await expect(page.getByRole("heading", { name: "Recent checks" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
