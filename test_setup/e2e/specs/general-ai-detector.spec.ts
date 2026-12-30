import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/general/ai-detector", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e091");
  });

  test("the page loads, shows its heading and the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    await expect(page.getByRole("heading", { name: "AI Detector" }).first()).toBeVisible();
    await expect(page.getByLabel("Your text")).toBeVisible();
    await expect(page.getByText("Check a text, then humanize it")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Fill in an example puts sample text into the text box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    const textBox = page.getByLabel("Your text");
    await expect(textBox).toHaveValue("");
    await page.getByRole("button", { name: "Fill in an example" }).click();
    await expect(textBox).toHaveValue(/In today's fast-paced digital landscape/);
    await expectHealthy(page, problems);
  });

  test("typing text shows its word count and a short-text warning", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    await page.getByLabel("Your text").fill("Hello there friend");
    await expect(page.getByText(/3 words\. Short text is very hard to judge/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the optional context box opens and accepts notes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    await page.getByText("Add context (optional)").click();
    const context = page.getByLabel("Context");
    await expect(context).toBeVisible();
    await context.fill("Written for a school newsletter");
    await expect(context).toHaveValue("Written for a school newsletter");
    await expectHealthy(page, problems);
  });

  test("typing text explains why the example button is off", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    await page.getByLabel("Your text").fill("Some words of my own");
    await expect(page.getByRole("button", { name: "Fill in an example" })).toBeDisabled();
    await expect(page.getByText("The example is for an empty text box, so your text is not replaced.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a saved result marks the flagged phrases inside the checked text", async ({ page }) => {
    const problems = watchPage(page);
    const text = "Good start. Furthermore, the plan works. In conclusion, we ship.";
    const draft = JSON.stringify({
      step: "detect",
      originalText: text,
      text,
      detect: {
        ai_score: 0.8,
        verdict: "Likely AI",
        reason: "Stacked transitions.",
        flagged_patterns: ['"Furthermore"', '"In conclusion"'],
        suggested_changes: [],
      },
      humanize: null,
      recheck: null,
    });
    // Seeded before the page reads storage, and only when empty, so the page's own saves cannot undo it.
    await page.addInitScript(
      ([key, value]) => {
        if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
      },
      ["tools.ai-detector.wizard.v1", draft],
    );
    await page.goto("/general/ai-detector");
    const marked = page.getByRole("region", { name: "Your text with flagged phrases marked" });
    await expect(marked).toBeVisible();
    await expect(marked.locator("mark")).toHaveText(["Furthermore", "In conclusion"]);
    await expectHealthy(page, problems);
  });

  test("the Check text button is shown and enabled, and empty submit shows a validation message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/ai-detector");
    // Not clicked with text: pressing it sends the text to an AI model.
    const checkButton = page.getByRole("button", { name: "Check text" });
    await expect(checkButton).toBeEnabled();
    await expect(page.getByText("Your text is sent to the AI model when you press Check.")).toBeVisible();
    // Empty text fails validation before any model call.
    await checkButton.click();
    await expect(page.getByText("Paste the text you want to analyze")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
