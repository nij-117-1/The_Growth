import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the New skill form, retrying the click until the form's Name field shows (the first click can land before the page is interactive). */
async function openNewSkillForm(page: Page): Promise<void> {
  const nameField = page.getByLabel("Name", { exact: true });
  await expect(async () => {
    await page.getByRole("button", { name: "New skill" }).click();
    await expect(nameField).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}

test.describe("/agent-builder/skills", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, process.env.E2E_ACCOUNT ?? "e2e023");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/skills");
    await expect(page.getByRole("heading", { name: "Skill Studio" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists saved skills, or shows the empty state, with an enabled New skill button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/skills");
    const newButton = page.getByRole("button", { name: "New skill" });
    await expect(newButton).toBeVisible();
    await expect(newButton).toBeEnabled();
    const empty = page.getByText("Start from an example", { exact: true });
    if (await empty.isVisible()) {
      await expect(page.getByText("No skills yet.", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Use this example" }).first()).toBeEnabled();
    } else {
      await expect(page.getByText(/^\d+ saved\.$/)).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the New skill form opens with Name, When to use it and Instructions fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/skills");
    await openNewSkillForm(page);
    await expect(page.getByText("The first save is version 1. Every later save adds a version.")).toBeVisible();
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
    await expect(page.getByLabel("When to use it", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Instructions", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create skill" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a name with capital letters is rejected with a message and nothing is saved", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/skills");
    await openNewSkillForm(page);
    await page.getByLabel("Name", { exact: true }).fill("Bad Fake Name");
    await page.getByLabel("When to use it", { exact: true }).fill("Use when testing a made-up flow");
    await page.getByLabel("Instructions", { exact: true }).fill("Check the made-up steps in order.");
    await page.getByRole("button", { name: "Create skill" }).click();
    await expect(page.getByText(/lowercase letters, numbers, and hyphens/i)).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/agent-builder\/skills$/);
    await expectHealthy(page, problems);
  });

  test("creating a skill opens it at version 1, lists it, and hides the admin-only shortcut", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-skill-${Date.now()}`;
    await page.goto("/agent-builder/skills");
    await openNewSkillForm(page);
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("When to use it", { exact: true }).fill("Use when checking made-up notes");
    await page.getByLabel("Instructions", { exact: true }).fill("Read each made-up note and list its title.");
    await page.getByRole("button", { name: "Create skill" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/skills\/[^/]+$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByText(/^Version 1 of 1 /)).toBeVisible();
    await expect(page.getByRole("link", { name: "All skills" })).toBeVisible();
    // Use in a new agent is for admins only, so a user should not see it.
    await expect(page.getByRole("link", { name: "Use in a new agent" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("saving an edit adds version 2 and the history lists both versions", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-edit-${Date.now()}`;
    await page.goto("/agent-builder/skills");
    await openNewSkillForm(page);
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("When to use it", { exact: true }).fill("Use when editing made-up notes");
    await page.getByLabel("Instructions", { exact: true }).fill("First draft of made-up instructions.");
    await page.getByRole("button", { name: "Create skill" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/skills\/[^/]+$/, { timeout: 20_000 });

    await page.getByLabel("Instructions", { exact: true }).fill("Second draft with a made-up extra step.");
    await page.getByLabel("What changed? (optional)").fill("Added extra step");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("v1", { exact: true })).toBeVisible();
    // v2 is also the current version, so its row reads "v2 Current".
    await expect(page.getByText(/^v2\s*Current/)).toBeVisible();
    await expect(page.getByText("Added extra step", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("viewing an older version is read-only and offers Restore", async ({ page }) => {
    const problems = watchPage(page);
    const name = `fake-restore-${Date.now()}`;
    await page.goto("/agent-builder/skills");
    await openNewSkillForm(page);
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("When to use it", { exact: true }).fill("Use when restoring made-up notes");
    await page.getByLabel("Instructions", { exact: true }).fill("Original made-up wording.");
    await page.getByRole("button", { name: "Create skill" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/skills\/[^/]+$/, { timeout: 20_000 });

    await page.getByLabel("Instructions", { exact: true }).fill("Changed made-up wording.");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });

    // The version list is newest first, so v1 is the last View button.
    await page.getByRole("button", { name: "View" }).last().click();
    await expect(page.getByText("Version 1 (read-only)", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Restore this version" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
