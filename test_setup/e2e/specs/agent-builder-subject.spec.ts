import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const SUBJECT_NAME = "Fake Guitar Practice";

/**
 * Opens the page. If the account has no skills yet, adds one fake subject from the navbar
 * (the subject switcher only shows on /learn and /growth) and then reopens the page.
 */
async function openWithSubject(page: Page): Promise<void> {
  await page.goto("/agent-builder/subject");
  const editor = page.getByRole("textbox", { name: /^Contents of / });
  if (await editor.isVisible()) return;
  await page.goto("/learn");
  await page.getByRole("button", { name: "Add subject" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill(SUBJECT_NAME);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Skip and add", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/agent-builder/subject");
  await expect(page.getByRole("textbox", { name: /^Contents of / })).toBeVisible();
}

test.describe("/agent-builder/subject", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e025");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/subject");
    await expect(page.getByRole("heading", { name: "Skill notes", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows either the skill switcher with the notes editor, or the no-skills message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/subject");
    const nav = page.getByRole("navigation", { name: "Skills" });
    const empty = page.getByText("You have no skills yet. Add one to give it notes.");
    if (await nav.isVisible()) {
      await expect(nav.getByRole("link").first()).toBeVisible();
      await expect(page.getByRole("textbox", { name: /^Contents of / })).toBeVisible();
    } else {
      await expect(empty).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("adding a subject from the navbar lists it here with the notes editor", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSubject(page);
    const nav = page.getByRole("navigation", { name: "Skills" });
    await expect(nav.getByRole("link").first()).toBeVisible();
    await expect(page.getByText(/Agents with "profile" on read this in this skill/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Edit with AI box is set up but not run", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSubject(page);
    const aiBox = page.getByRole("region", { name: /Edit .* with AI/ });
    await expect(aiBox.getByRole("textbox", { name: "What should the AI change?" })).toBeVisible();
    // Not clicked: "Edit with AI" sends the file to a model. Disabled until text is typed, and never typed here.
    await expect(aiBox.getByRole("button", { name: "Edit with AI" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("typing a note enables Save, and the note is kept after a reload", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSubject(page);
    const editor = page.getByRole("textbox", { name: /^Contents of / });
    const save = page.getByRole("button", { name: "Save", exact: true });
    await expect(save).toBeDisabled();
    const note = `Fake focus ${Date.now()}`;
    await editor.fill(`## Current focus\n- ${note}`);
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText(/ saved$/).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: /^Contents of / })).toHaveValue(new RegExp(note));
    await expectHealthy(page, problems);
  });

  test("after a save, Recent changes shows an entry for the file", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSubject(page);
    const editor = page.getByRole("textbox", { name: /^Contents of / });
    await editor.fill(`## Current focus\n- Fake change ${Date.now()}`);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/ saved$/).first()).toBeVisible();
    await expect(page.getByText(/Recent changes \(\d+\)/)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
