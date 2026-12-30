import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake text only. "Read aloud" is checked for state, never pressed, so no real audio plays and no model is involved.
const FAKE_NOTE = "Good morning, Ms. Test Pilot. Your harbour walk starts at nine.";

test.describe("/general/text-to-speech", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e099");
  });

  test("the page loads and shows its heading, text box and controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    await expect(page.getByRole("heading", { name: "Text to Speech" })).toBeVisible();
    await expect(page.getByLabel("Text to speak")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Voice", exact: true })).toBeVisible();
    await expect(page.getByLabel("Speed")).toBeVisible();
    await expect(page.getByText("Voices marked online send your text to that voice's provider.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state: empty text keeps Read aloud disabled and Recent shows its empty message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    await expect(page.getByRole("button", { name: "Read aloud" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Clear text" })).toBeDisabled();
    await expect(page.getByText("Nothing read yet. Paste a sentence and press Read aloud; it is kept here to replay.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear recent speech" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("typing enables Read aloud and updates the character count; Clear text empties it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    const box = page.getByLabel("Text to speak");
    await box.fill(FAKE_NOTE);
    await expect(page.getByRole("button", { name: "Read aloud" })).toBeEnabled();
    await expect(page.getByText(`${FAKE_NOTE.length} / 4000`)).toBeVisible();

    await page.getByRole("button", { name: "Clear text" }).click();
    await expect(box).toHaveValue("");
    await expect(page.getByRole("button", { name: "Read aloud" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("an empty box offers two samples; choosing one fills the box and hides the samples", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    await page.waitForLoadState("networkidle");
    const sample = page.getByRole("button", { name: "Morning note", exact: true });
    await expect(page.getByText("Nothing typed yet. Start with a sample, or type your own text.")).toBeVisible();
    // Wait until React has attached the click handler, not only until the markup appears.
    await expect(async () => {
      await sample.click();
      await expect(page.getByLabel("Text to speak")).toHaveValue(/Good morning\./, { timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByLabel("Text to speak")).toHaveValue(/Good morning\./);
    await expect(page.getByRole("button", { name: "Read aloud" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Morning note", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("text over the 4000 character limit shows a message and blocks Read aloud", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    const box = page.getByLabel("Text to speak");
    await box.fill("a".repeat(4001));
    await expect(box).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("4001 / 4000 · remove 1 characters")).toBeVisible();
    await expect(page.getByRole("button", { name: "Read aloud" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the Speed menu lists the four rates and the chosen rate stays on screen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    const speed = page.getByLabel("Speed");
    await speed.click();
    for (const rate of ["0.75×", "1×", "1.25×", "1.5×", "2×"]) {
      await expect(page.getByRole("option", { name: rate, exact: true })).toBeVisible();
    }
    await page.getByRole("option", { name: "1.5×", exact: true }).click();
    await expect(speed).toHaveText("1.5×");
    await expectHealthy(page, problems);
  });

  test("the Voice menu always offers System default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/text-to-speech");
    const voice = page.getByRole("combobox", { name: "Voice", exact: true });
    await expect(voice).toHaveText("System default");
    await voice.click();
    await expect(page.getByRole("option", { name: "System default", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });
});
