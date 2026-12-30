import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. "New case", "Start questioning", "Ask", "Answer" and "Accuse" are not clicked:
// they call the AI model or need a generated case. They are checked for presence only.
test.describe("/think/cross-examine", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e318");
  });

  test("the page loads and opens on the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/cross-examine");
    await expect(page.getByRole("heading", { name: "Your interview sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("region", { name: "Your interview sessions" }).locator("header").getByRole("button", { name: "New session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first-run empty state tells the user to start a session", async ({ page }) => {
    await page.goto("/think/cross-examine");
    await expect(page.getByRole("heading", { name: "Your interview sessions" })).toBeVisible({ timeout: 20_000 });
    const empty = page.getByText("No sessions yet. Start a new one to begin.");
    // The seeded user keeps sessions created by earlier runs, so this only applies on a first run.
    test.skip(!(await empty.isVisible()), "user already has sessions from an earlier run");
    await expect(empty).toBeVisible();
  });

  test("New session opens Cross-Examine with Find the liar selected", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/cross-examine");
    await page.getByRole("region", { name: "Your interview sessions" }).locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cross-Examine", level: 1 })).toBeVisible({ timeout: 20_000 });
    const mode = page.getByRole("group", { name: "Mode" });
    await expect(mode.getByRole("button", { name: "Find the liar" })).toHaveAttribute("aria-pressed", "true");
    await expect(mode.getByRole("button", { name: "Be the liar" })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText("Three witnesses. One is lying", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Be the liar switches the intro and back again", async ({ page }) => {
    await page.goto("/think/cross-examine");
    await page.getByRole("region", { name: "Your interview sessions" }).locator("header").getByRole("button", { name: "New session", exact: true }).click();
    const mode = page.getByRole("group", { name: "Mode" });
    await expect(mode.getByRole("button", { name: "Find the liar" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });

    await mode.getByRole("button", { name: "Be the liar" }).click();
    await expect(mode.getByRole("button", { name: "Be the liar" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("You did something and must hide it.", { exact: false })).toBeVisible();
    await expect(page.getByText("Three witnesses. One is lying", { exact: false })).toBeHidden();

    await mode.getByRole("button", { name: "Find the liar" }).click();
    await expect(mode.getByRole("button", { name: "Find the liar" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Three witnesses. One is lying", { exact: false })).toBeVisible();
  });

  test("a new session explains a round, and the accusation tray says what is missing", async ({ page }) => {
    await page.goto("/think/cross-examine");
    await page.getByRole("region", { name: "Your interview sessions" }).locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByRole("heading", { name: "How a round goes" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Example, made up for this page", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your accusation" })).toBeHidden();
    // Not clicked: "New case" calls the AI model. The tray only appears once a case exists.
  });

  test("setting and level choices update, and New case is ready", async ({ page }) => {
    await page.goto("/think/cross-examine");
    await page.getByRole("region", { name: "Your interview sessions" }).locator("header").getByRole("button", { name: "New session", exact: true }).click();
    const setting = page.getByRole("group", { name: "Setting" });
    const level = page.getByRole("group", { name: "Level" });

    await expect(setting.getByRole("button", { name: "Office" })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
    await expect(level.getByRole("button", { name: "Medium" })).toHaveAttribute("aria-pressed", "true");
    await expect(setting.getByRole("button", { name: "Spy mission" })).toBeEnabled();

    await setting.getByRole("button", { name: "Hotel" }).click();
    await level.getByRole("button", { name: "Hard" }).click();
    await expect(setting.getByRole("button", { name: "Hotel" })).toHaveAttribute("aria-pressed", "true");
    await expect(level.getByRole("button", { name: "Hard" })).toHaveAttribute("aria-pressed", "true");

    // Not clicked: "New case" calls the AI model. Checked as ready only.
    await expect(page.getByRole("button", { name: "New case" })).toBeEnabled();
  });
});
