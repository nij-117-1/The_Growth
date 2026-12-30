import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "Find Recipes" and "Regenerate" send food and preferences to an AI model, so they are
// never clicked with input. The only click on "Find Recipes" is the empty-input check, which returns
// before any request is sent.
const FAKE_ITEMS = "Fakeleaf greens, mock rice grains, testcheese cubes";
const FAKE_DIET = "Zorblax-free";
const FAKE_CUISINE = "Fakeland comfort food";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("/personal/recipe-finder", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e266");
  });

  test("the page loads and shows its heading, form fields and Find Recipes button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    await expect(page.getByRole("heading", { name: "What Can I Cook?", level: 1 })).toBeVisible();
    await expect(page.getByText("Decide what to eat with what is already at home", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Or list the food you have")).toBeVisible();
    await expect(page.getByLabel("Allergies or diet (optional)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Find Recipes" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new visit shows the empty state and no result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    await expect(page.getByText("No recipes yet", { exact: true })).toBeVisible();
    await expect(page.getByText("For example: eggs, spinach, rice, feta.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Regenerate" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("clicking Find Recipes with no photo and no food list shows the validation message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    // Wait for hydration: a click on the server-rendered button before React attaches its handler does nothing.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Find Recipes" }).click();
    await expect(page.getByText("Add a photo or list the food you have.", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a selected photo shows its name and can be removed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    await page.locator("#recipe_file").setInputFiles({
      name: "fake-fridge.png",
      mimeType: "image/png",
      buffer: PNG_1X1,
    });
    await expect(page.getByText("fake-fridge.png")).toBeVisible();
    await page.getByRole("button", { name: "Remove selected file" }).click();
    await expect(page.getByText("fake-fridge.png")).toHaveCount(0);
    await expect(page.getByText("Choose an image")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the preferences section opens and shows the choice fields and a custom cuisine box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    const toggle = page.getByRole("button", { name: /Preferences/ });
    await expect(toggle).toBeVisible();
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    await expect(page.getByRole("combobox", { name: "Meal" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Maximum time" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Cooking skill" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Servings" })).toBeVisible();
    await page.getByRole("combobox", { name: "Cuisine preference (optional)" }).click();
    await page.getByRole("option", { name: "Other / Custom" }).click();
    await expect(page.getByLabel("Custom cuisine")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typed food, diet and a custom cuisine survive a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    await page.getByLabel("Or list the food you have").fill(FAKE_ITEMS);
    await page.getByLabel("Allergies or diet (optional)").fill(FAKE_DIET);
    const toggle = page.getByRole("button", { name: /Preferences/ });
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    await page.getByRole("combobox", { name: "Cuisine preference (optional)" }).click();
    await page.getByRole("option", { name: "Other / Custom" }).click();
    await page.getByLabel("Custom cuisine").fill(FAKE_CUISINE);
    // The draft is saved shortly after the last change; wait for a saved status, not "Saving…".
    await expect(page.getByText(/Saved to your account|Saved on this device only|Draft saved locally/).first()).toBeAttached();
    await page.reload();
    await expect(page.getByLabel("Or list the food you have")).toHaveValue(FAKE_ITEMS);
    await expect(page.getByLabel("Allergies or diet (optional)")).toHaveValue(FAKE_DIET);
    // Clean up the saved draft so later tests start from an empty form.
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expect(page.getByLabel("Or list the food you have")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the example link fills the food list but does not run the search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/recipe-finder");
    await page.getByRole("button", { name: "Fill in an example list" }).click();
    await expect(page.getByLabel("Or list the food you have")).toHaveValue(/eggs, spinach, rice/);
    await expect(page.getByText("No recipes yet", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expectHealthy(page, problems);
  });

  test("a saved result shows the food check, and a wrong item can be removed and a missed one added", async ({ page }) => {
    const problems = watchPage(page);
    // Fake stored result. No model call: "Search again with this list" is never clicked here.
    const fakeResult = {
      detected_items: ["fakeleaf greens", "mock rice grains", "fake mystery jar"],
      pantry_summary: "Fake pantry for a test.",
      summary: "Fake summary.",
      recipes: [
        {
          name: "Fake rice bowl",
          why_it_fits: "Fake reason.",
          uses_from_your_items: ["mock rice grains"],
          missing_items: ["Fake sauce"],
          steps: ["Fake step one."],
          total_time: "10 minutes",
          difficulty: "easy",
          tips: "",
        },
      ],
    };
    await page.goto("/");
    await page.evaluate((value) => {
      localStorage.setItem("tools.recipe_finder.v1.result", JSON.stringify(value));
    }, fakeResult);
    await page.goto("/personal/recipe-finder");
    await expect(page.getByRole("heading", { name: "Check what I saw" })).toBeVisible();
    await page.getByRole("button", { name: "Remove fake mystery jar" }).click();
    await expect(page.getByText("fake mystery jar")).toHaveCount(0);
    await page.getByLabel("Add a food you have").fill("fake lemon");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("fake lemon", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Search again with this list" })).toBeEnabled();
    await page.getByRole("button", { name: "Reset form to defaults" }).click();
    await page.getByRole("button", { name: "Confirm reset" }).click();
    await expectHealthy(page, problems);
  });
});
