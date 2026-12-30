import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const SKILL_A = "Fake Pottery";
const SKILL_B = "Fake Juggling";

/** Creates an invented skill through the add dialog, unless the account already has one with that name. */
async function ensureSkill(page: Page, name: string): Promise<void> {
  await page.goto("/skills");
  await expect(page.getByRole("heading", { level: 1, name: "Skills" })).toBeVisible();
  if (await page.getByRole("heading", { level: 3, name }).count()) return;
  await page.getByRole("button", { name: /^(New skill|Add your first skill)$/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Add master subject" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByRole("button", { name: "Next" }).click();
  // Step 2 renames the dialog to "About you and <name>", so find the one open dialog by role.
  const step2 = page.getByRole("dialog");
  await expect(step2.getByRole("heading", { name: `About you and ${name}` })).toBeVisible();
  await step2.getByRole("button", { name: "Skip and add" }).click();
  await expect(page.getByRole("heading", { level: 3, name })).toBeVisible({ timeout: 20_000 });
}

test.describe("/skills", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e293");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/skills");
    await expect(page.getByRole("heading", { level: 1, name: "Skills" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: /^\d+ skills?$/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(New skill|Add your first skill)$/ }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first-run state: no skills shows the empty message and add button", async ({ page }) => {
    await page.goto("/skills");
    await expect(page.getByRole("heading", { level: 1, name: "Skills" })).toBeVisible();
    test.skip((await page.getByRole("heading", { level: 2, name: "0 skills" }).count()) === 0, "account already has skills; the empty state only shows on a fresh account");
    await expect(page.getByRole("heading", { level: 2, name: "0 skills" })).toBeVisible();
    await expect(page.getByText("No skills yet")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add your first skill" })).toBeVisible();
    await expect(page.getByText("Example", { exact: true })).toBeVisible();
  });

  test("adding a skill through the two-step dialog lists it", async ({ page }) => {
    const problems = watchPage(page);
    await ensureSkill(page, SKILL_A);
    await page.goto("/skills");
    // The skill is either the one in use (top panel) or a row under "Other skills".
    await expect(page.getByRole("heading", { level: 3, name: SKILL_A })).toBeVisible();
    await expect(page.getByRole("button", { name: `Edit ${SKILL_A}` })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("using a skill moves it to the In use panel and offers its board", async ({ page }) => {
    const problems = watchPage(page);
    await ensureSkill(page, SKILL_A);
    await page.goto("/skills");
    const row = page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: SKILL_A }) });
    const use = row.getByRole("button", { name: "Use this skill" });
    if (await use.count()) {
      await use.click();
      await expect(page.getByText(`${SKILL_A} is now the skill in use`)).toBeVisible();
    }
    const panel = page.getByRole("region", { name: "In use now" });
    await expect(panel.getByRole("heading", { level: 3, name: SKILL_A })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Open its board" })).toHaveAttribute("href", "/dashboard?view=skill");
    await expect(panel.getByRole("link", { name: "Maps and trees" })).toHaveAttribute("href", "/learn/knowledge-map");
    await expectHealthy(page, problems);
  });

  test("editing a skill opens it prefilled and saves", async ({ page }) => {
    const problems = watchPage(page);
    await ensureSkill(page, SKILL_A);
    await page.goto("/skills");
    await page.getByRole("button", { name: `Edit ${SKILL_A}` }).click();
    const dialog = page.getByRole("dialog", { name: "Edit master subject" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Name")).toHaveValue(SKILL_A);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 3, name: SKILL_A })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("deleting a skill asks first, and Keep it leaves it in place", async ({ page }) => {
    const problems = watchPage(page);
    await ensureSkill(page, SKILL_B);
    await page.goto("/skills");
    await page.getByRole("button", { name: `Delete ${SKILL_B}` }).click();
    const confirm = page.getByRole("dialog", { name: `Delete ${SKILL_B}?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Keep it" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("heading", { level: 3, name: SKILL_B })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("deleting a skill removes it from the list after confirming", async ({ page }) => {
    const problems = watchPage(page);
    await ensureSkill(page, SKILL_B);
    await page.goto("/skills");
    await page.getByRole("button", { name: `Delete ${SKILL_B}` }).click();
    const confirm = page.getByRole("dialog", { name: `Delete ${SKILL_B}?` });
    await confirm.getByRole("button", { name: `Delete ${SKILL_B}`, exact: true }).click();
    await expect(page.getByText(`Deleted ${SKILL_B}.`)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 3, name: SKILL_B })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
