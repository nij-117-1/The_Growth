import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. Analyze Ingredients calls an AI model, so it is never clicked with input;
// the only click is the empty-input check, which returns before any request is sent.
const FAKE_LIST = "Fakeberry syrup, dried testfruit, mock citric acid";
const FAKE_AVOID = "Zorblax nuts";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("/personal/ingredients", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e255");
  });

  test("the page loads and shows its heading, form fields and Analyze button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    await expect(page.getByRole("heading", { name: "Ingredients Checker", level: 1 })).toBeVisible();
    await expect(page.getByText("Know what is in a packaged food", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Or type the ingredients")).toBeVisible();
    await expect(page.getByLabel("Things you avoid (optional)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Analyze Ingredients" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new visit shows the empty state with a sample list and no result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    await expect(page.getByText("No analysis yet", { exact: true })).toBeVisible();
    await expect(page.getByText("wheat flour, sugar, palm oil, whey powder, soy lecithin", { exact: false })).toBeVisible();
    await expect(page.getByText("Health level", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("Use an example list fills the text box once, then the button goes away", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    const example = page.getByRole("button", { name: "Use an example list" });
    await expect(example).toBeVisible();
    await example.click();
    await expect(page.getByLabel("Or type the ingredients")).toHaveValue(/wheat flour, sugar, palm oil/);
    await expect(example).toHaveCount(0);
    // Clean up the saved draft so later tests start from an empty form.
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expect(page.getByLabel("Or type the ingredients")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("clicking Analyze with no photo and no text shows the validation message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    // The click must land after hydration, or the handler is not attached yet (dev server compiles on first visit).
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Analyze Ingredients" }).click();
    await expect(page.locator('form [role="alert"]')).toContainText("Add a photo or type the ingredients to analyze.");
    await expectHealthy(page, problems);
  });

  test("a selected photo shows its name and can be removed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    await page.locator("#ingredients_file").setInputFiles({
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

  test("typed ingredients and avoid list survive a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    await page.getByLabel("Or type the ingredients").fill(FAKE_LIST);
    await page.getByLabel("Things you avoid (optional)").fill(FAKE_AVOID);
    // The draft is written 300 ms after the last change; wait for the final "saved" status, not "Saving…".
    await expect(page.getByText(/Saved to your account|Saved on this device only|Draft saved locally/).first()).toBeAttached();
    await page.reload();
    await expect(page.getByLabel("Or type the ingredients")).toHaveValue(FAKE_LIST);
    await expect(page.getByLabel("Things you avoid (optional)")).toHaveValue(FAKE_AVOID);
    // Clean up the saved draft so later tests start from an empty form.
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expect(page.getByLabel("Or type the ingredients")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("Reset to defaults needs a second tap and then clears the typed fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/ingredients");
    await page.getByLabel("Or type the ingredients").fill(FAKE_LIST);
    await page.getByLabel("Things you avoid (optional)").fill(FAKE_AVOID);
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expect(page.getByLabel("Or type the ingredients")).toHaveValue("");
    await expect(page.getByLabel("Things you avoid (optional)")).toHaveValue("");
    await expectHealthy(page, problems);
  });
});
