import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * /practice/speech-rehearsal is a redirect. Speech Rehearsal now lives in Extempore,
 * so old links must land on /communicate/extempore. Fake text only. No model is called.
 */
test.describe("/practice/speech-rehearsal", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e270");
  });

  test("the old link redirects to Extempore and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/speech-rehearsal");
    await expect(page).toHaveURL(/\/communicate\/extempore$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Extempore", exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the redirected page opens on the Practise tab with its steps", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/speech-rehearsal");
    await expect(page.getByRole("tab", { name: "Practise" })).toHaveAttribute("aria-selected", "true", { timeout: 20_000 });
    const steps = page.getByRole("list", { name: "Steps" });
    await expect(steps).toContainText("Topic");
    await expect(steps).toContainText("Speak");
    await expect(steps).toContainText("Listen and rate");
    await expectHealthy(page, problems);
  });

  test("the topic choices are shown, and the AI topic button is enabled without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/speech-rehearsal");
    await expect(page.getByRole("radio", { name: /Give me a topic/ })).toBeAttached({ timeout: 20_000 });
    await expect(page.getByRole("radio", { name: /I will choose/ })).toBeAttached();
    await expect(page.getByRole("radio", { name: /One of my stories/ })).toBeAttached();
    await page.getByRole("radio", { name: /Give me a topic/ }).check({ force: true });
    // Not clicked: "Give me a topic" calls an AI model.
    await expect(page.getByRole("button", { name: "Give me a topic", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("typing my own topic on the redirected page opens the speak step", async ({ page }) => {
    const problems = watchPage(page);
    const topic = "A fake example of a time I learned from a small mistake";
    await page.goto("/practice/speech-rehearsal");
    await page.getByRole("radio", { name: /I will choose/ }).check({ force: true });
    await page.getByLabel("Your topic", { exact: true }).fill(topic);
    const start = page.getByRole("button", { name: "Start: I am ready to speak" });
    await expect(start).toBeEnabled({ timeout: 20_000 });
    await start.click();
    await expect(page.getByRole("heading", { name: topic })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Back to the topic" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new account sees the empty takes state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice/speech-rehearsal");
    await expect(page.getByRole("heading", { name: "Your takes", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/No takes yet\./)).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
