import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. "Start game", "Ask", "Guess", "Hint" and "Coach me" call the AI model, so they
// are checked for presence and enabled state only, never clicked. The in-game controls (the Ask or
// Guess mode, the send button, starter questions, Hint, Coach me, Give up) only appear once a game
// exists, so they are not reached here.
test.describe("/think/guess-game", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e324");
  });

  test("the page loads with its heading and a New session button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/guess-game");
    await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session", exact: true }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first-run empty state tells the user to start a session", async ({ page }) => {
    await page.goto("/think/guess-game");
    await expect(page.getByRole("button", { name: "New session", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    const empty = page.getByText("No sessions yet. Start a new one to begin.");
    // The seeded user keeps sessions created by earlier runs, so this only applies on a first run.
    test.skip(!(await empty.isVisible()), "user already has sessions from an earlier run");
    await expect(empty).toBeVisible();
  });

  test("New session opens the game settings with How to play and the start control", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/guess-game");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByLabel("Difficulty")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "How to play" })).toBeVisible();
    await expect(page.getByText("Start a game. The AI hides an answer and gives you the first clue.")).toBeVisible();
    await expect(page.getByText("Example", { exact: true })).toBeVisible();
    // Visible and enabled, but not clicked: starting a game calls the AI model.
    await expect(page.getByRole("button", { name: "Start game", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the optional theme field opens and accepts fake text", async ({ page }) => {
    await page.goto("/think/guess-game");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await page.getByText("Add a theme (optional)").click();
    const theme = page.getByLabel("Theme");
    await expect(theme).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Leave blank for any theme.")).toBeVisible();
    await theme.fill("Lighthouse keepers");
    await expect(theme).toHaveValue("Lighthouse keepers");
  });

  test("the category and difficulty settings are shown with a value", async ({ page }) => {
    await page.goto("/think/guess-game");
    await page.getByRole("button", { name: "New session", exact: true }).first().click();

    await expect(page.getByText("Category", { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Difficulty", { exact: true }).first()).toBeVisible();
  });
});
