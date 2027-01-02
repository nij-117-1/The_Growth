import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Opens the page on a fresh puzzle session, so the level board is shown.
 * Level buttons, "Surprise me", "Get a hint" and "Check answer" are never clicked: they call the AI.
 */
async function openBoard(page: Page): Promise<void> {
  await page.goto("/think/puzzle");
  const switcher = page.getByRole("button", { name: /^Sessions\. Current:/ });
  await expect(switcher).toBeVisible({ timeout: 20_000 });
  const before = Number((await switcher.textContent())?.match(/(\d+)$/)?.[1]);
  await switcher.click();
  await page.getByRole("button", { name: "New puzzle session" }).click();
  // The new session remounts the page: wait for it before typing.
  await expect(switcher).toHaveText(new RegExp(`\\D${before + 1}$`), { timeout: 20_000 });
  await expect(page.getByLabel("Theme (optional)")).toBeVisible({ timeout: 20_000 });
}

test.describe("/think/puzzle", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa003");
  });

  test("the page loads with its heading and session switcher", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/puzzle");
    await expect(page.getByRole("heading", { name: "Logic Games", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: "Puzzles", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: /^Sessions\. Current:/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new session shows the theme, the four levels and the warm-up", async ({ page }) => {
    const problems = watchPage(page);
    await openBoard(page);
    await expect(page.getByLabel("Theme (optional)")).toHaveAttribute("placeholder", "e.g. Ancient Egypt, space travel");
    for (const level of ["novice", "intermediate", "expert", "genius"]) {
      await expect(page.getByRole("button", { name: new RegExp(`(^|suggested )${level}`, "i") })).toBeEnabled();
    }
    await expect(page.getByRole("button", { name: /suggested intermediate/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Surprise me with any level" })).toBeEnabled();
    await expect(page.getByRole("heading", { name: /Warm up with this/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("More options shows the puzzle type and thinking skill pickers", async ({ page }) => {
    const problems = watchPage(page);
    await openBoard(page);
    await page.getByText("More options", { exact: false }).first().click();
    await expect(page.getByLabel("Puzzle Type")).toBeVisible();
    await expect(page.getByLabel("Thinking skill")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a typed theme is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await openBoard(page);
    await page.getByLabel("Theme (optional)").fill("Ancient Egypt");
    await page.waitForTimeout(2000);
    await page.reload();
    await expect(page.getByLabel("Theme (optional)")).toHaveValue("Ancient Egypt", { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
