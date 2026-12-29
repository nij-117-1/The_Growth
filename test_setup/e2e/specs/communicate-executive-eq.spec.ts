import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// This page has no tabs or modes in APP_CATALOGUE.md. It is a session picker: the list opens first,
// then "New session" opens the setup form. "Start the meeting" is not clicked because it calls a model.

test.describe("/communicate/executive-eq", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e052");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await expect(page.getByRole("heading", { name: "Executive EQ Simulator" }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of Executive EQ sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await expect(page.getByRole("heading", { name: "Your Executive EQ sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("New session opens the setup form with its controls enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByRole("button", { name: "Start the meeting" })).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByText("What do you need to pull off?", { exact: true })).toBeVisible();
    await expect(page.getByText("Skill to practise", { exact: true })).toBeVisible();
    await expect(page.getByText("Difficulty", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup form shows the worked example", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByText("Too blunt:", { exact: false })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("With subtext:", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the optional role and industry section expands", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByText("Your role and industry (optional)", { exact: true }).click();
    await expect(page.getByText("Your role", { exact: true })).toBeVisible();
    await expect(page.getByText("Industry", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup form warns that the meeting is sent to the AI model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/executive-eq");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByText("The meeting and coaching are AI-generated.", { exact: false })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
