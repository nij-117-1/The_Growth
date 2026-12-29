import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/chat/agents?agent=builtin-creative-assets", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e030");
  });

  test("the page loads with the Creative Assets agent selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-creative-assets");
    await expect(page.getByRole("heading", { name: "How can Creative Assets help?" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Suggests names, titles, hashtags and marketing lines, each with why it works.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start form asks what is needed, with a Taglines default", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-creative-assets");
    const type = page.getByLabel("What do you need?");
    await expect(type).toBeVisible({ timeout: 20_000 });
    await expect(type).toHaveValue("Taglines");
    for (const option of ["Product Names", "Hashtags", "SEO Titles", "Slogans", "Email Subject Lines", "Random"]) {
      await expect(type.locator("option", { hasText: option })).toHaveCount(1);
    }
    await expect(page.getByLabel(/What are you naming or promoting\?/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start button refuses to start with no topic and asks for it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-creative-assets");
    const topic = page.getByLabel(/What are you naming or promoting\?/);
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await expect(topic).toHaveValue("");
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText("Fill this in to start.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the fake topic, type and audience can be filled in and the More options open", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-creative-assets");
    await expect(page.getByLabel("What do you need?")).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("What do you need?").selectOption("Hashtags");
    await expect(page.getByLabel("What do you need?")).toHaveValue("Hashtags");
    await page.getByLabel(/What are you naming or promoting\?/).fill("Lantern Bakery weekend market stall");
    await page.getByLabel(/Audience and tone/).fill("Local families, cheerful and plain");
    await page.getByText("More options").click();
    await expect(page.getByLabel(/Number of suggestions/)).toHaveValue("5");
    await expect(page.getByLabel(/Examples you like/)).toBeVisible();
    // Start is deliberately not clicked: it would send the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expect(page.getByText("What you enter is sent to the AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows the form instead of the chat composer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/chat/agents?agent=builtin-creative-assets");
    await expect(page.getByRole("heading", { name: "How can Creative Assets help?" })).toBeVisible({ timeout: 20_000 });
    // Required fields mean the form is the only way in, so the free-text composer is hidden.
    await expect(page.getByLabel("Message", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel(/What are you naming or promoting\?/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
