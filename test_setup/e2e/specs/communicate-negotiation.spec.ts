import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Negotiation Practice is a session picker: the list opens first, then "New session" opens the setup form.
// "Start negotiation" and "Start a new negotiation" are not clicked because they call a model.
// Example chips only fill the text box, so they are safe to click.

test.describe("/communicate/negotiation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e057");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await expect(page.getByRole("heading", { name: "Negotiation Practice" }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of negotiation sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await expect(page.getByText("Your negotiation sessions", { exact: false })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("New session opens the setup form with its start button enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByRole("button", { name: "Start negotiation" })).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByLabel("What do you want to practise? (optional)")).toBeVisible();
    await expect(page.getByRole("group", { name: "Examples" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup form shows the empty result state before any negotiation", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByText("No negotiation yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the empty result shows the three steps and a labelled example brief", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByText("No negotiation yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Brief", { exact: true })).toBeVisible();
    await expect(page.getByText("Talk", { exact: true })).toBeVisible();
    await expect(page.getByText("Debrief", { exact: true })).toBeVisible();
    await expect(page.getByText("Example brief, written by hand (not AI output)", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example chip fills the situation box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByRole("button", { name: "Ask for a raise" }).click();
    await expect(page.getByLabel("What do you want to practise? (optional)")).toHaveValue(/raise/, { timeout: 10_000 });
    await expectHealthy(page, problems);
  });

  test("More options reveals difficulty, stakes, domain and opponent settings set to Random", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.locator("summary", { hasText: "More options" }).click();
    await expect(page.getByText("Difficulty", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Stakes", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Domain", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Opponent style", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Random").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-time tips expand and list three ideas", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/negotiation");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByText("New to negotiating? Three ideas first", { exact: true }).click();
    await expect(page.getByText("Walk-away:", { exact: false })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Trade, do not just give:", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
