import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/motivation?tool=quote", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e261");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=quote");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("tab", { name: "Quote" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("the Quote and Reflect tabs switch content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=quote");
    await expect(page.getByRole("heading", { name: "Motivational Quote" })).toBeVisible();

    await page.getByRole("tab", { name: "Reflect" }).click();
    await expect(page).toHaveURL(/tool=reflect/);
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Get my questions" })).toBeVisible();

    await page.getByRole("tab", { name: "Quote" }).click();
    await expect(page).toHaveURL(/tool=quote/);
    await expect(page.getByRole("heading", { name: "Motivational Quote" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows before any quote is made", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=quote");
    await expect(page.getByText("No quote yet")).toBeVisible();
    await expect(page.getByText("Say how you feel, or tap a mood, then get your quote.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("tapping a mood fills in how you feel, and the AI submit button is ready", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=quote");
    const moods = page.getByRole("group", { name: "Quick moods" });
    await moods.getByRole("button", { name: "Overwhelmed" }).click();
    await expect(page.getByLabel("How are you feeling?")).toHaveValue("Overwhelmed");
    // Not clicked: submitting would call the AI model.
    await expect(page.getByRole("button", { name: "Get my quote" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("switching to the Quote API source shows keyword and author fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation?tool=quote");
    await page.getByRole("button", { name: "More options" }).click();
    await page.getByRole("combobox", { name: "Quote Source" }).click();
    await page.getByRole("option", { name: "Quote API (random, no AI)" }).click();

    await expect(page.getByLabel("Keyword (optional)")).toBeVisible();
    await expect(page.getByLabel("Author (optional)")).toBeVisible();
    await expect(page.getByLabel("How are you feeling?")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get a quote" })).toBeEnabled();
    await expect(
      page.getByText("A random quote from ZenQuotes. Nothing you typed about your mood is sent.")
    ).toBeVisible();
    // Not clicked: the quote is fetched from an outside service, so the test stops before submitting.
    await expectHealthy(page, problems);
  });
});
