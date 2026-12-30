import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/remember/memory-helper", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e276");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await expect(page.getByRole("heading", { name: "Create mnemonics" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the form shows the prefilled topic, the Best Fit technique and a ready submit button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await expect(page.getByLabel("Facts or Data to Memorize")).toHaveValue(/Photosynthesis/);
    await expect(page.getByLabel("Mnemonic Technique")).toHaveText(/Best Fit/);
    await expect(page.getByText("The assistant picks the technique that suits your content.")).toBeVisible();
    await expect(page.getByText("Your text is sent to the AI model set up for your account", { exact: false })).toBeVisible();
    // Not clicked: pressing it sends the text to an AI model.
    await expect(page.getByRole("button", { name: "Create Mnemonics", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("choosing another technique changes the guide under the picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await page.getByLabel("Mnemonic Technique").click();
    await page.getByRole("option", { name: "Acronyms" }).click();
    await expect(page.getByLabel("Mnemonic Technique")).toHaveText(/Acronyms/);
    await expect(page.getByText("Build a word from the first letters of the items.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a topic shorter than 5 characters is refused with a message before any model call", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    // Wait for hydration first: text typed before it is applied is lost or appended to the prefilled topic.
    await page.waitForLoadState("networkidle");
    const topic = page.getByLabel("Facts or Data to Memorize");
    await topic.fill("abc");
    await expect(page.getByText("At least 5 characters. 3/2000")).toBeVisible();
    // Validation runs in the browser; the form does not reach the model with a short topic.
    await page.getByRole("button", { name: "Create Mnemonics", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Topic must be at least 5 characters" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the typed topic is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await page.waitForLoadState("networkidle");
    const topic = page.getByLabel("Facts or Data to Memorize");
    const text = "Tove's grocery list: lemons, oats, basil, rye";
    await topic.fill(text);
    await expect(page.getByText("At least 5 characters.", { exact: false })).toContainText(`${text.length}/2000`);
    // Wait for the draft save to finish (the form writes after a short debounce) before reloading.
    await expect(
      page.getByText(/^(Saved to your account|Saved on this device only|Draft saved locally)$/).first(),
    ).toBeAttached({ timeout: 10_000 });
    await page.reload();
    await expect(page.getByLabel("Facts or Data to Memorize")).toHaveValue(text);
    await expectHealthy(page, problems);
  });

  test("an example asks before it replaces text the person typed, and keeps the text on Keep my text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await page.waitForLoadState("networkidle");
    const topic = page.getByLabel("Facts or Data to Memorize");
    const text = "Tove's grocery list: lemons, oats, basil, rye";
    await topic.fill(text);
    await page.getByRole("button", { name: "The 8 planets", exact: true }).click();
    // Not run yet: the first tap only asks. Running an example would call the model.
    await expect(page.getByText("Replace your text with the “The 8 planets” example?")).toBeVisible();
    await page.getByRole("button", { name: "Keep my text" }).click();
    await expect(topic).toHaveValue(text);
    await expectHealthy(page, problems);
  });

  test("the empty state points to the form when nothing has been created yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-helper");
    await expect(page.getByText("No mnemonics yet")).toBeVisible();
    await expect(page.getByText("Paste some facts and generate to see memory hooks", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
