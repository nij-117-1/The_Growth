import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the page and starts a new session, so the battle setup form is shown. Nothing is submitted, so no model is called. */
async function openNewSession(page: Page): Promise<void> {
  await page.goto("/think/battleground");
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByRole("button", { name: "Enter the battleground" })).toBeVisible({ timeout: 20_000 });
}

test.describe("/think/battleground", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e313");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/battleground");
    await expect(page.getByRole("heading", { name: "Battleground Simulator", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of battleground sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/battleground");
    await expect(page.getByRole("heading", { name: "Your battleground sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session shows the setup form and the empty state with its controls enabled", async ({ page }) => {
    const problems = watchPage(page);
    await openNewSession(page);
    await expect(page.getByRole("button", { name: "Enter the battleground" })).toBeEnabled();
    await expect(page.getByText("One click starts a battle")).toBeVisible();
    await expect(page.getByText("Your settings and moves are sent to your AI model.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Personalise reveals the callsign and background fields, and typed text is kept", async ({ page }) => {
    const problems = watchPage(page);
    await openNewSession(page);
    await page.getByText("Personalise", { exact: false }).first().click();
    const callsign = page.getByLabel("Callsign");
    await expect(callsign).toBeVisible();
    await expect(page.getByLabel("Background")).toBeVisible();
    await callsign.fill("Test Callsign Nine");
    await expect(callsign).toHaveValue("Test Callsign Nine");
    await expectHealthy(page, problems);
  });

  test("the Difficulty choice can be changed to Hard", async ({ page }) => {
    const problems = watchPage(page);
    await openNewSession(page);
    await page.getByRole("combobox", { name: "Difficulty" }).click();
    await page.getByRole("option", { name: "Hard", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Difficulty" })).toContainText("Hard");
    await expectHealthy(page, problems);
  });

  test("All sessions returns to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await openNewSession(page);
    await page.getByRole("button", { name: "All sessions" }).click();
    await expect(page.getByRole("heading", { name: "Your battleground sessions" })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
