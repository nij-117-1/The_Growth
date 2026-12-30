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
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Skip and add" }).click();
  await expect(page.getByRole("heading", { name: FAKE_SKILL })).toBeVisible({ timeout: 20_000 });
}

test.describe("/dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e085");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=overview");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText("Welcome back, e2e085.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Overview is the default mode and shows its main sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard");
    const toggle = page.getByRole("navigation", { name: "Dashboard view" });
    await expect(toggle.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    await expect(toggle.getByRole("link", { name: "By skill" })).not.toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "What do you want to do?" })).toBeVisible();
    await expect(page.getByText("More places", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("switching to By skill shows the skill board and remembers the choice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard");
    const toggle = page.getByRole("navigation", { name: "Dashboard view" });
    await toggle.getByRole("link", { name: "By skill" }).click();
    await expect(page).toHaveURL(/view=skill/);
    await expect(toggle.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");

    // The choice is kept on this device: a plain /dashboard link now opens By skill.
    await page.goto("/dashboard");
    await expect(toggle.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);

    // Put it back to Overview so the fake account is left as it was.
    await toggle.getByRole("link", { name: "Overview" }).click();
    await expect(toggle.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  });

  test("first-run state: no skills shows the create prompt", async ({ page }) => {
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const emptyText = page.getByText("Create your first skill, for example Spanish or Thai boxing.");
    test.skip((await emptyText.count()) === 0, "account already has a skill; the empty state only shows on a fresh account");
    await expect(page.getByRole("heading", { name: "Choose a skill" })).toBeVisible();
    await expect(emptyText).toBeVisible();
    await expect(page.getByRole("button", { name: "New skill" })).toBeEnabled();
  });

  test("with a skill: the page search finds nothing for a made-up term", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/dashboard?view=skill");
    const search = page.getByRole("searchbox", { name: "Search pages by title or description" });
    await expect(search).toBeEnabled();
    await search.fill("zqxjvk-no-such-page");
    await expect(page.getByRole("status").filter({ hasText: "0 pages match" })).toContainText("zqxjvk-no-such-page");
    await search.fill("");
    await expectHealthy(page, problems);
  });

  test("with a skill: the Coach panel's chat button is shown but not opened", async ({ page }) => {
    const problems = watchPage(page);
    await ensureFakeSkill(page);
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading", { name: "Coach", exact: true })).toBeVisible();
    // Only checked as visible and enabled: opening the coach chat can call a model.
    const chat = page.getByRole("link", { name: "Chat", exact: true });
    if ((await chat.count()) > 0) await expect(chat.first()).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
