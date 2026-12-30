import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Creates a fake skill from the list page and waits until its editor page opens. */
async function createFakeSkill(page: Page, name: string, instructions: string): Promise<void> {
  await page.goto("/agent-builder/skills");
  // The first click can land before the page has hydrated, so retry until the form opens.
  await expect(async () => {
    await page.getByRole("button", { name: "New skill" }).click();
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("When to use it", { exact: true }).fill("Use when checking made-up notes");
  await page.getByLabel("Instructions", { exact: true }).fill(instructions);
  await page.getByRole("button", { name: "Create skill" }).click();
  await expect(page).toHaveURL(/\/agent-builder\/skills\/[^/]+$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

test.describe("/agent-builder/skills/[itemId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, process.env.E2E_ACCOUNT ?? "e2e024");
  });

  test("an unknown skill id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/skills/fake-missing-skill-id");
    await expect(page.getByText(/not found|404/i).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new skill opens with its name, version line, All skills link, and no admin-only shortcut", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-open-${Date.now()}`;
    await createFakeSkill(page, name, "Read each made-up note and list its title.");
    await expect(page.getByText(/^Version 1 of 1 /)).toBeVisible();
    await expect(page.getByRole("link", { name: "All skills" })).toBeVisible();
    // Use in a new agent is for admins only, so a user should not see it.
    await expect(page.getByRole("link", { name: "Use in a new agent" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the editor shows the saved instructions and Save is disabled until something changes", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-fields-${Date.now()}`;
    const instructions = "Saved made-up instructions for the editor.";
    await createFakeSkill(page, name, instructions);
    await expect(page.getByLabel("Instructions", { exact: true })).toHaveValue(instructions);
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
    await expect(page.getByRole("button", { name: "Save as new version" })).toBeDisabled();
    // The line under the title says why Save is off, and Copy names the saved version.
    await expect(page.getByText("No changes yet. Edit a field to save version 2.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy saved SKILL.md" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("saving an edit adds version 2 and the history lists both versions with the note", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-edit-${Date.now()}`;
    await createFakeSkill(page, name, "First draft of made-up instructions.");
    await page.getByLabel("Instructions", { exact: true }).fill("Second draft with a made-up extra step.");
    await page.getByLabel("What changed? (optional)").fill("Added extra step");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });
    // The newest row carries a "Current" marker; the older row does not.
    await expect(page.getByText(/^v1\b/).first()).toBeVisible();
    await expect(page.getByText("Current", { exact: true })).toBeVisible();
    await expect(page.getByText("Added extra step", { exact: true })).toBeVisible();
    // The history says which field changed, and the first version is marked as such.
    await expect(page.getByText("Changed: Instructions", { exact: true })).toBeVisible();
    await expect(page.getByText("First version", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("viewing version 1 is read-only, and Restore brings its wording back as a new version", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-restore-${Date.now()}`;
    const original = "Original made-up wording.";
    await createFakeSkill(page, name, original);
    await page.getByLabel("Instructions", { exact: true }).fill("Changed made-up wording.");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });

    // The version list is newest first, so v1 is the last View button.
    await page.getByRole("button", { name: "View" }).last().click();
    await expect(page.getByText("Version 1 (read-only)", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Restore this version" })).toBeEnabled();

    await page.getByRole("button", { name: "Restore this version" }).click();
    await expect(page.getByText(/^Version 3 of 3 /)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("Instructions", { exact: true })).toHaveValue(original);
    await expectHealthy(page, problems);
  });

  test("delete needs a second tap that names the skill, then returns to the Skill Studio list", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-delete-${Date.now()}`;
    await createFakeSkill(page, name, "Made-up text to delete.");
    await page.getByRole("button", { name: `Delete ${name} and all its versions` }).click();
    const confirm = page.getByRole("button", { name: `Confirm delete of ${name} and all its versions` });
    await expect(confirm).toBeVisible();
    await confirm.click();
    await expect(page).toHaveURL(/\/agent-builder\/skills$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Skill Studio" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
