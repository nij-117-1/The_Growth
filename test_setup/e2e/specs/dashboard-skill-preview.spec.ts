import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FAKE_SKILL = "Fake Gardening";

/** Makes sure the account has one invented skill, creating it through /skills if needed. */
async function ensureFakeSkill(page: Page): Promise<void> {
  await page.goto("/skills");
  const existing = page.getByRole("heading", { name: FAKE_SKILL });
  if (await existing.count()) return;
  await page.getByRole("button", { name: /^(New skill|Add your first skill)$/ }).first().click();
  await page.getByLabel("Name").fill(FAKE_SKILL);
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Skip and add" }).click();
  await expect(page.getByRole("heading", { name: FAKE_SKILL })).toBeVisible({ timeout: 20_000 });
}

test.describe("/dashboard/skill-preview", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e086");
  });

  test("the old preview link redirects to the By skill dashboard view", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard/skill-preview");
    await expect(page).toHaveURL(/\/dashboard\?view=skill$/, { timeout: 20_000 });
    await expect(page.getByRole("navigation", { name: "Dashboard view" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the By skill view is marked as the current view", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    const toggle = page.getByRole("navigation", { name: "Dashboard view" });
    await expect(toggle.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");
    await expect(toggle.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);
  });

  test("switching from By skill to Overview changes the view", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    const toggle = page.getByRole("navigation", { name: "Dashboard view" });
    await toggle.getByRole("link", { name: "Overview" }).click();
    await expect(page).toHaveURL(/\/dashboard\?view=overview$/, { timeout: 20_000 });
    await expect(toggle.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);
  });

  test("first-run state: no active skill shows the Choose a skill prompt", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    const emptyHint = page.getByText(/Create your first skill|Pick a skill to open its board\./);
    const hasSkillSwitcher = (await page.getByRole("combobox", { name: "Switch skill" }).count()) > 0;
    test.skip(hasSkillSwitcher, "account already has an active skill; the empty state only shows on a fresh account");
    await expect(page.getByRole("heading", { name: "Choose a skill" })).toBeVisible();
    await expect(emptyHint).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with a skill: the board shows its name, the skill switcher, Apps and Coach", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading", { name: FAKE_SKILL })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("combobox", { name: "Switch skill" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Apps \(\d+\)/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Coach" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding and removing an app on the board updates its button", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading", { name: FAKE_SKILL })).toBeVisible({ timeout: 20_000 });
    // App toggles are the buttons with aria-pressed ("Add X to <skill>" / "Remove X from <skill>").
    // The Tasks and Notes box buttons use the same verbs but are not toggles, so they are excluded.
    // The add/remove toggles only appear for search results, so search for a common letter.
    await page.getByRole("searchbox", { name: "Search pages by title or description" }).or(page.getByLabel("Search pages by title or description")).fill("e");
    await expect(page.getByRole("status").filter({ hasText: /pages? match/ })).toBeVisible({ timeout: 15_000 });
    // Playwright's pressed filter also matches buttons with no aria-pressed, so select on the attribute.
    const first = page.locator('button[aria-pressed][aria-label$=" to Fake Gardening"], button[aria-pressed][aria-label$=" from Fake Gardening"]').first();
    await expect(first).toBeVisible();
    // The button's label flips between Add and Remove, so find it through its row's page link instead.
    const title = ((await first.getAttribute("aria-label")) ?? "").replace(/^(Add|Remove) /, "").replace(/ (to|from) Fake Gardening$/, "");
    const toggle = page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name: title, exact: true }) })
      .getByRole("button", { name: /^(Add|Remove) / });
    const wasOn = (await toggle.getAttribute("aria-pressed")) === "true";
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", wasOn ? "false" : "true", { timeout: 15_000 });
    // Put the fake skill back the way it was.
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", wasOn ? "true" : "false", { timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
