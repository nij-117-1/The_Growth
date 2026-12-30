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
  // exact: the Next.js dev-tools button is also named "Open Next.js Dev Tools" in dev mode.
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Skip and add" }).click();
  await expect(page.getByRole("heading", { name: FAKE_SKILL })).toBeVisible({ timeout: 20_000 });
}

test.describe("/agent-builder/by-skill", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e011");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/by-skill");
    await expect(page.getByRole("heading", { name: "Agents by skill" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state: no skills shows the empty message", async ({ page }) => {
    await page.goto("/agent-builder/by-skill");
    await expect(page.getByRole("heading", { name: "Agents by skill" })).toBeVisible();
    const skillNav = page.getByRole("navigation", { name: "Skills" });
    test.skip((await skillNav.count()) > 0, "account already has a skill; the empty state only shows on a fresh account");
    await expect(page.getByText("No skills yet", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add your first skill" })).toHaveAttribute("href", "/skills");
  });

  test("with a skill: shows the skill switcher and the shared subject.md notes", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/agent-builder/by-skill");
    const skills = page.getByRole("navigation", { name: "Skills" });
    await expect(skills.getByRole("link", { name: FAKE_SKILL })).toBeVisible();
    await expect(page.getByRole("heading", { name: "subject.md" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Edit notes" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with a skill: lists its agents with On/Off switches", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/agent-builder/by-skill");
    await expect(page.getByRole("heading", { name: /^Agents \(\d+ of \d+ on\)$/ })).toBeVisible();
    const switches = page.getByRole("switch");
    await expect(switches.first()).toBeVisible();
    expect(await switches.count()).toBeGreaterThan(0);
    await expectHealthy(page, problems);
  });

  test("switching an agent off and back on updates its switch", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/agent-builder/by-skill");
    // The first switch is the skill's Coach, which is locked; use the first switch that can be changed.
    const firstSwitch = page.getByRole("switch", { disabled: false }).first();
    await expect(firstSwitch).toBeVisible();
    const wasOn = (await firstSwitch.getAttribute("aria-checked")) === "true";
    await firstSwitch.click();
    await expect(firstSwitch).toHaveAttribute("aria-checked", wasOn ? "false" : "true", { timeout: 15_000 });
    // Restore the original state so the fake account is left as it was.
    await firstSwitch.click();
    await expect(firstSwitch).toHaveAttribute("aria-checked", wasOn ? "true" : "false", { timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("search and the On/Off filter narrow the agent list, and the empty result can be cleared", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/agent-builder/by-skill");
    await page.getByRole("button", { name: "Off", exact: true }).click();
    const switches = page.getByRole("switch", { name: /in this skill$/ });
    const shownOff = await switches.count();
    for (let i = 0; i < shownOff; i++) {
      await expect(switches.nth(i)).toHaveAttribute("aria-checked", "false");
    }
    if (shownOff === 0) await expect(page.getByText(/No agent matches/)).toBeVisible();
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByRole("searchbox", { name: "Search agents in this skill" }).fill("zz-no-such-agent");
    await expect(page.getByText(/No agent matches/)).toBeVisible();
    await page.getByRole("button", { name: "Show all agents" }).click();
    await expect(page.getByRole("heading", { name: /^Agents \(\d+ of \d+ on\)$/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an agent that is on shows a Chat button (not clicked, so no model is called)", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/agent-builder/by-skill");
    const onRow = page.getByRole("listitem").filter({ has: page.getByRole("switch", { checked: true, disabled: false }) }).first();
    await expect(onRow.getByRole("button", { name: /chat/i })).toBeVisible();
    await expect(onRow.getByRole("button", { name: /chat/i })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
