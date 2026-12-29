import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "Check Nutrients" calls an AI model, so it is never clicked with input;
// the only submit is the empty-input check, which returns before any request is sent.
const FAKE_FOODS = "Fakeberry porridge, 2 mock bananas";
const FAKE_GOAL = "Zorblax iron";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("/personal/nutrition", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e264");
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
    // The draft is written after a short delay; wait for a final save status, not "Saving…".
    await expect(page.getByText(/Saved to your account|Saved on this device only|Draft saved locally/).first()).toBeAttached();
    await page.reload();
    await expect(page.getByLabel("Or type the foods or label text")).toHaveValue(FAKE_FOODS);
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
});
