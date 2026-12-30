import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const TEMPLATE_NAME = "e2e_fake_template";

/** Opens the Adaptive Tutor tab and starts a new session so the form is shown. Nothing is sent to a model. */
async function openNewTutorSession(page: Page): Promise<void> {
  await page.goto("/learn/adaptive-tutor");
  await page.getByRole("tab", { name: "Adaptive Tutor", exact: true }).click();
  // The session list rows are named "<session name> Last opened" and open the session. Use one if it exists.
  const row = page.getByRole("button", { name: /Last opened/ }).first();
  if (await row.isVisible({ timeout: 10_000 }).catch(() => false)) await row.click();
  else await page.getByRole("button", { name: "New session", exact: true }).first().click();
  await expect(page.getByLabel("What do you want to understand?")).toBeVisible({ timeout: 20_000 });
}

test.describe("/learn/adaptive-tutor", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa063");
  });

  test("the page loads with its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("tab", { name: "Adaptive Tutor", exact: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Prompt Templates", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Adaptive Tutor tab shows the session list, then the lesson form with its submit button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await page.getByRole("tab", { name: "Adaptive Tutor", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Adaptive Tutor" }).or(page.getByRole("button", { name: "New session", exact: true }).first())).toBeVisible({ timeout: 20_000 });
    await openNewTutorSession(page);
    await expect(page.getByLabel("Your level")).toBeVisible();
    await expect(page.getByText("Learning style", { exact: true }).first()).toBeVisible();
    // The submit button sends the question to an AI model, so only check that it is shown and enabled.
    await expect(page.getByRole("button", { name: "Explain it to me", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty state shows No lesson yet, and an example question fills the box without sending", async ({ page }) => {
    const problems = watchPage(page);
    await openNewTutorSession(page);
    await expect(page.getByText("No lesson yet", { exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Why does ice float on water?", exact: true }).click();
    await expect(page.getByLabel("What do you want to understand?")).toHaveValue("Why does ice float on water?");
    // Choosing an example never sends it: the lesson is still empty.
    await expect(page.getByText("No lesson yet", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the persona picker offers the built-in personas", async ({ page }) => {
    const problems = watchPage(page);
    await openNewTutorSession(page);
    // The persona picker is inside the collapsed "More options" section. Picking a persona only fills the text, it sends nothing.
    await page.getByRole("button", { name: "More options", exact: true }).click();
    await page.getByRole("combobox", { name: "Start from a persona" }).click();
    await page.getByRole("option", { name: "Socratic tutor", exact: true }).click();
    await expect(page.getByLabel("How the tutor should teach")).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the Prompt Templates tab saves a fake template and lists it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await page.getByRole("tab", { name: "Prompt Templates", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Prompt Templates", exact: true })).toBeVisible({ timeout: 20_000 });
    await page.getByLabel("Name", { exact: true }).fill(TEMPLATE_NAME);
    await page.getByLabel("How the tutor should teach", { exact: true }).fill("Fake teaching style for an end-to-end test.");
    await page.getByRole("button", { name: "Create template", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: `Saved "${TEMPLATE_NAME}"` })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: `Edit ${TEMPLATE_NAME}`, exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a saved template can be deleted again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/adaptive-tutor");
    await page.getByRole("tab", { name: "Prompt Templates", exact: true }).click();
    const deleteButton = page.getByRole("button", { name: `Delete ${TEMPLATE_NAME}`, exact: true });
    if (!(await deleteButton.isVisible().catch(() => false))) {
      await page.getByLabel("Name", { exact: true }).fill(TEMPLATE_NAME);
      await page.getByLabel("How the tutor should teach", { exact: true }).fill("Fake teaching style for an end-to-end test.");
      await page.getByRole("button", { name: "Create template", exact: true }).click();
      await expect(deleteButton).toBeVisible({ timeout: 20_000 });
    }
    page.once("dialog", (dialog) => void dialog.accept());
    await deleteButton.click();
    await expect(page.getByRole("status").filter({ hasText: `Deleted "${TEMPLATE_NAME}".` }).first()).toBeVisible({ timeout: 20_000 });
    await expect(deleteButton).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
