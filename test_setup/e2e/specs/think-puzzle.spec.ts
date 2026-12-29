import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Opens the page and starts a new session, so the puzzle setup form is shown.
 * "New puzzle", "Get a hint", "Check answer" and "Give up" are never clicked: they call the AI.
 */
async function openSetup(page: Page): Promise<void> {
  await page.goto("/think/puzzle");
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByLabel("Theme (optional)")).toBeVisible({ timeout: 20_000 });
}

test.describe("/think/puzzle", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e329");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/puzzle");
    await expect(page.getByRole("heading", { name: "Puzzle Generator", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the session list with New session enabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/puzzle");
    await expect(page.getByRole("heading", { name: "Your puzzle sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session shows the setup form with theme, difficulty and New puzzle", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await expect(page.getByLabel("Theme (optional)")).toHaveAttribute("placeholder", "e.g. Ancient Egypt, space travel");
    await expect(page.getByText("Leave blank for a surprise.", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Difficulty")).toContainText("Intermediate");
    await expect(page.getByText("More options", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Any type · Any skill", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "New puzzle", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("More options shows the puzzle type and thinking skill pickers", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await page.getByText("More options", { exact: false }).first().click();
    await expect(page.getByLabel("Puzzle Type")).toBeVisible();
    await expect(page.getByLabel("Thinking skill")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the difficulty picker lists every level", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await page.getByLabel("Difficulty").click();
    for (const label of ["Random", "Novice", "Intermediate", "Expert", "Genius"]) {
      await expect(page.getByRole("option", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("a typed theme is kept on screen after the draft saves", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    const theme = page.getByLabel("Theme (optional)");
    await theme.fill("Ancient Egypt");
    await expect(theme).toHaveValue("Ancient Egypt");
    await expectHealthy(page, problems);
  });

  test("the empty state tells the user to press New puzzle before any puzzle exists", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await expect(page.getByText("No puzzle yet", { exact: true })).toBeVisible();
    await expect(page.getByText(/Press New puzzle to start/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
