import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/tools/creative-assets", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e340");
  });

  test("the old tool route redirects to the Creative Assets agent in Chat", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/creative-assets");
    await expect(page).toHaveURL(/\/chat\/agents\?agent=builtin-creative-assets/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How can Creative Assets help?" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the agent description and start form are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/creative-assets");
    await expect(page.getByText("Suggests names, titles, hashtags and marketing lines, each with why it works.")).toBeVisible({ timeout: 20_000 });
    const type = page.getByLabel("What do you need?");
    await expect(type).toHaveValue("Taglines");
    await expect(page.getByLabel(/What are you naming or promoting\?/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a fake topic and audience can be typed in, and the Start button stays enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/creative-assets");
    await expect(page.getByLabel(/What are you naming or promoting\?/)).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("What do you need?").selectOption("Slogans");
    await page.getByLabel(/What are you naming or promoting\?/).fill("Juniper Lane bike repair shop");
    await page.getByLabel(/Audience and tone/).fill("Busy commuters, friendly");
    await expect(page.getByLabel(/What are you naming or promoting\?/)).toHaveValue("Juniper Lane bike repair shop");
    // Start is not clicked: it sends the prompt to an AI model.
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the More options section opens with its fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/creative-assets");
    await expect(page.getByText("More options")).toBeVisible({ timeout: 20_000 });
    await page.getByText("More options").click();
    await expect(page.getByLabel(/Number of suggestions/)).toHaveValue("5");
    await expect(page.getByLabel(/Examples you like/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
