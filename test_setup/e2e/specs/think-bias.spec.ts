import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/bias", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e314");
  });

  test("the page loads and shows its heading and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await expect(page.getByRole("heading", { name: "Cognitive Bias Inoculator", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /← Think/ })).toHaveAttribute("href", "/think");
    await expectHealthy(page, problems);
  });

  test("the form shows the field of interest with its default and the target bias picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    const interest = page.getByLabel("Your Field of Interest");
    await expect(interest).toBeVisible();
    await expect(interest).toHaveValue("Trading");
    await expect(interest).toHaveAttribute("placeholder", "e.g. Trading, Dating, Engineering");
    await expect(page.getByLabel("Target Bias")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the target bias picker lists every bias, with random as the default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    const picker = page.getByLabel("Target Bias");
    await expect(picker).toContainText("Random bias");
    await picker.click();
    for (const label of ["Random bias", "Anchoring", "Availability", "Confirmation", "Sunk Cost", "Framing"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("the generate button is shown and enabled, and it is not clicked because it calls the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    const generate = page.getByRole("button", { name: "Generate scenario", exact: true });
    await expect(generate).toBeVisible();
    await expect(generate).toBeEnabled();
    await expect(page.getByText(/AI-generated\. Your field of interest/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty field of interest shows a validation message and does not submit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    // Wait until the saved-draft status is shown, so the form has finished loading before we edit it.
    await expect(page.getByRole("status").filter({ hasText: /Local draft|Session draft|Saved|saved/ }).first()).toBeVisible();
    const interest = page.getByLabel("Your Field of Interest");
    await interest.fill("");
    await expect(interest).toHaveValue("");
    await page.getByRole("button", { name: "Generate scenario", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Field of interest is required" })).toBeVisible();
    await expect(page.getByText("Add a model profile in Settings > AI")).toHaveCount(0);
    await expect(page.getByText("No scenario yet", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("text typed right after the page opens is not replaced by the default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    // Type straight away, without waiting for the page to finish loading.
    const interest = page.getByLabel("Your Field of Interest");
    await interest.fill("Gardening");
    // Once the draft has saved, the typed value must still be there.
    await expect(page.getByRole("status").filter({ hasText: /Saved|saved/ }).first()).toBeVisible();
    await expect(interest).toHaveValue("Gardening");
    await expectHealthy(page, problems);
  });

  test("the empty state explains the first step before any scenario exists", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await expect(page.getByText("No scenario yet", { exact: true })).toBeVisible();
    await expect(page.getByText(/Trading with Anchoring gives a stock-price scenario/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a typed field of interest is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await expect(page.getByRole("status").filter({ hasText: /Local draft|Session draft|Saved|saved/ }).first()).toBeVisible();
    const interest = page.getByLabel("Your Field of Interest");
    await interest.fill("Gardening");
    await expect(page.getByRole("status").filter({ hasText: /Saved|saved/ }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Your Field of Interest")).toHaveValue("Gardening", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });
});
