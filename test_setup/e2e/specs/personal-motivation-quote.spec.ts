import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Note: "Get my quote", "Get a quote" and "Get my questions" are NOT clicked. They call the AI
// model or the ZenQuotes API. Their visibility and enabled state are checked instead.

test.describe("/personal/motivation/quote", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e259");
  });

  test("the route redirects to the Quote tab and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    await expect(page).toHaveURL(/\/personal\/motivation\?tool=quote/);
    await expect(page.getByRole("heading", { name: "Motivational Quote" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Quote" })).toHaveAttribute("aria-selected", "true");
    await expectHealthy(page, problems);
  });

  test("the Quote form shows its fields and the AI submit button is ready", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    await expect(page.getByLabel("How are you feeling?")).toBeVisible();
    await expect(page.getByLabel("Quote Source")).toBeVisible();
    await expect(page.getByRole("button", { name: "Get my quote" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a quick mood chip fills in the feeling field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    const feeling = page.getByLabel("How are you feeling?");
    await page.getByRole("group", { name: "Quick moods" }).getByRole("button", { name: "Overwhelmed" }).click();
    await expect(feeling).toHaveValue("Overwhelmed");
    await expectHealthy(page, problems);
  });

  test("the empty state shows no quote and an empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    await expect(page.getByText("No quote yet")).toBeVisible();
    await expect(page.getByText("Say how you feel, or tap a mood, then get your quote.")).toBeVisible();
    await expect(page.getByText("Quote history")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("switching the source to the Quote API swaps the fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    await page.getByLabel("Quote Source").click();
    await page.getByRole("option", { name: "Quote API (random, no AI)" }).click();
    await expect(page.getByLabel("How are you feeling?")).toHaveCount(0);
    await expect(page.getByLabel("Keyword (optional)")).toBeVisible();
    await expect(page.getByLabel("Author (optional)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Get a quote" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the Reflect tab opens its own journal", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/motivation/quote");
    await page.getByRole("tab", { name: "Reflect" }).click();
    await expect(page).toHaveURL(/tool=reflect/);
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    await expect(page.getByText("No prompts yet")).toBeVisible();
    await expect(page.getByRole("button", { name: "Get my questions" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
