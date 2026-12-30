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
    await expect(page.getByRole("heading", { name: "Bias Trainer", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /← Think/ })).toHaveAttribute("href", "/think");
    await expectHealthy(page, problems);
  });

  test("the form shows the field of interest with its default and the bias choices", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    const interest = page.getByLabel("Your field of interest");
    await expect(interest).toHaveValue("Trading");
    await expect(interest).toHaveAttribute("placeholder", "e.g. Trading, Dating, Engineering");
    const choices = page.getByRole("group", { name: "Which bias?" });
    for (const label of ["Surprise me", "Anchoring", "Availability", "Confirmation", "Sunk cost", "Framing"]) {
      await expect(choices.getByRole("radio", { name: label, exact: true })).toBeAttached();
    }
    await expect(choices.getByRole("radio", { name: "Surprise me" })).toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the generate button is shown and enabled, and it is not clicked because it calls the AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    const generate = page.getByRole("button", { name: "Give me a scenario", exact: true });
    await expect(generate).toBeVisible();
    await expect(generate).toBeEnabled();
    await expect(page.getByText(/AI scenarios send your field of interest/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty field of interest shows a validation message and does not submit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    // Wait until the saved-draft status is shown, so the form has finished loading before we edit it.
    await expect(page.getByRole("status").filter({ hasText: /Local draft|Session draft|Saved|saved/ }).first()).toBeVisible();
    const interest = page.getByLabel("Your field of interest");
    await interest.fill("");
    await expect(interest).toHaveValue("");
    await page.getByRole("button", { name: "Give me a scenario", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Field of interest is required" })).toBeVisible();
    await expect(page.getByText("Add a model profile in Settings > AI")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("text typed right after the page opens is not replaced by the default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    // Type straight away, without waiting for the page to finish loading.
    const interest = page.getByLabel("Your field of interest");
    await interest.fill("Gardening");
    // Once the draft has saved, the typed value must still be there.
    await expect(page.getByRole("status").filter({ hasText: /Saved|saved/ }).first()).toBeVisible();
    await expect(interest).toHaveValue("Gardening");
    await expectHealthy(page, problems);
  });

  test("a written example hides the explanation until an answer is locked in, then records the verdict", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await expect(page.getByRole("status").filter({ hasText: /Local draft|Session draft|Saved|saved/ }).first()).toBeVisible();
    await page.getByRole("button", { name: "Play a written example", exact: true }).click();
    await expect(page.getByRole("heading", { name: "The situation" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "The rational path" })).toHaveCount(0);
    await page.getByRole("button", { name: "Lock in and reveal" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Write your answer first" })).toBeVisible();
    await page.getByLabel("Your gut answer").fill("My first thought");
    await page.getByRole("button", { name: "Lock in and reveal" }).click();
    await expect(page.getByRole("heading", { name: "The rational path" })).toBeVisible();
    await page.getByRole("button", { name: "No, I saw through it" }).click();
    await expect(page.getByText("Added to your record.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "No, I saw through it" })).toHaveAttribute("aria-pressed", "true");

    // Remove the round again, so the account is left as it was found.
    await page.getByText(/Past rounds/).click();
    await page.getByRole("button", { name: /^Delete .*Written example/ }).first().click();
    await page.getByRole("button", { name: /^Confirm delete/ }).click();
    await expectHealthy(page, problems);
  });

  test("a typed field of interest is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/bias");
    await expect(page.getByRole("status").filter({ hasText: /Local draft|Session draft|Saved|saved/ }).first()).toBeVisible();
    const interest = page.getByLabel("Your field of interest");
    await interest.fill("Gardening");
    await expect(page.getByRole("status").filter({ hasText: /Saved|saved/ }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Your field of interest")).toHaveValue("Gardening", { timeout: 10_000 });
    await expectHealthy(page, problems);
  });
});
