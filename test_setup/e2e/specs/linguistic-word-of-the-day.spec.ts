import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// "Show today's word" and "Check my sentence" call the AI model, so they are only checked for
// visibility and enabled state, never clicked. The "Listen" buttons read text aloud and are not clicked.
test.describe("/linguistic/word-of-the-day", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e227");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/word-of-the-day");
    await expect(page.getByRole("heading", { name: "Word of the Day", level: 1 })).toBeVisible();
    await expect(
      page.getByText("Learn one word a day in your target language", { exact: false }).first()
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the choices stay behind a disclosure and open to the style, theme and request fields", async ({ page }) => {
    await page.goto("/linguistic/word-of-the-day");
    const disclosure = page.getByText("Choose a style or theme (optional)", { exact: false }).first();
    await expect(disclosure).toBeVisible();
    await disclosure.click();
    await expect(page.getByText("Word style", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Theme", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Special request", { exact: true }).first()).toBeVisible();
  });

  test("the Show today's word button is visible and waits for a language pair without being clicked", async ({ page }) => {
    await page.goto("/linguistic/word-of-the-day");
    // This account has no language pair yet, so the tool asks for one and the button stays disabled.
    await expect(page.getByText("Choose a language pair before using this tool.", { exact: true })).toBeVisible();
    // Calls the AI model when enabled, so it is checked for visibility and disabled state only.
    const button = page.getByRole("button", { name: "Show today's word" });
    await expect(button).toBeVisible();
    await expect(button).toBeDisabled();
  });

  test("first visit shows the empty state with the komorebi example", async ({ page }) => {
    await page.goto("/linguistic/word-of-the-day");
    await expect(page.getByText("No word yet", { exact: true }).locator("visible=true").first()).toBeVisible();
    await expect(
      page.getByText("sunlight filtering through leaves", { exact: false }).locator("visible=true").first()
    ).toBeVisible();
    // No saved words yet, so the past-words list is not offered.
    await expect(page.getByText("Past words: do you remember them?", { exact: false })).toHaveCount(0);
  });

  test("the Word style list opens and offers the known styles", async ({ page }) => {
    await page.goto("/linguistic/word-of-the-day");
    await page.getByText("Choose a style or theme (optional)", { exact: false }).first().click();
    await page.getByLabel("Word style").click();
    for (const label of ["Basic", "Academic", "Poetic", "Slang"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
  });

  test("picking a custom theme and typing a special request keeps both values on screen", async ({ page }) => {
    await page.goto("/linguistic/word-of-the-day");
    await page.getByText("Choose a style or theme (optional)", { exact: false }).first().click();
    await page.getByLabel("Theme").click();
    await expect(page.getByRole("option", { name: "Nature", exact: true })).toBeVisible();
    await page.getByRole("option", { name: "Other / Custom", exact: true }).click();
    await page.getByPlaceholder("e.g. Ocean").fill("Ocean");
    await expect(page.getByPlaceholder("e.g. Ocean")).toHaveValue("Ocean");

    const request = page.getByPlaceholder("e.g. only words with no direct English translation");
    await request.fill("only words with no direct English translation");
    await expect(request).toHaveValue("only words with no direct English translation");
  });
});
