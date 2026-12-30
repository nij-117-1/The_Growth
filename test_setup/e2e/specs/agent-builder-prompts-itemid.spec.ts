import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const LIST = "/agent-builder/prompts";

/** Creates one fake prompt through the New prompt form and returns its detail URL. */
async function createFakePrompt(page: Page, name: string): Promise<void> {
  await page.goto(LIST);
  // A click that lands before the page has hydrated does nothing, so retry until the form opens.
  await expect(async () => {
    await page.getByRole("button", { name: "New prompt" }).click();
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("What it is for", { exact: true }).fill("Fake replies for a test helpdesk");
  await page.getByLabel("Prompt", { exact: true }).fill("You are a calm helpdesk agent. Reply in two short sentences.");
  await page.getByRole("button", { name: "Create prompt" }).click();
  await expect(page).toHaveURL(/\/agent-builder\/prompts\/[^/]+$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

test.describe("/agent-builder/prompts/[itemId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, process.env.E2E_ACCOUNT ?? "e2e018");
  });

  test("the Prompt Studio list loads, or shows its first-run state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(LIST);
    await expect(page.getByRole("heading", { name: "Prompt Studio" })).toBeVisible();
    const emptyState = page.getByText("Start from an example", { exact: true });
    if (await emptyState.isVisible()) {
      await expect(page.getByRole("button", { name: "Use this example" }).first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("a new prompt opens its own page at version 1", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake tone ${Date.now()}`;
    await createFakePrompt(page, name);
    await expect(page.getByText("Version 1 of 1", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
    await expectHealthy(page, problems);
  });

  test("saving an edit adds version 2, and the Save button waits for a change", async ({ page }) => {
    const problems = watchPage(page);
    await createFakePrompt(page, `Fake edit ${Date.now()}`);
    const save = page.getByRole("button", { name: "Save as new version" });
    await expect(save).toBeDisabled();

    await page.getByLabel("What it is for", { exact: true }).fill("Fake replies, now for billing questions");
    await page.getByLabel("What changed? (optional)").fill("Fake change note");
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByText("Version 2 of 2", { exact: false })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Fake change note")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an older version opens read-only and can be restored as a new version", async ({ page }) => {
    const problems = watchPage(page);
    await createFakePrompt(page, `Fake history ${Date.now()}`);
    await page.getByLabel("What it is for", { exact: true }).fill("Fake second wording");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText("Version 2 of 2", { exact: false })).toBeVisible({ timeout: 15_000 });

    const versionOne = page.getByRole("listitem").filter({ has: page.getByText("v1", { exact: true }) });
    await versionOne.getByRole("button", { name: "View" }).click();
    await expect(page.getByText("Version 1 (read-only)")).toBeVisible();
    await expect(page.getByLabel("What it is for", { exact: true }).last()).toHaveValue("Fake replies for a test helpdesk");

    await page.getByRole("button", { name: "Restore this version" }).click();
    await expect(page.getByText("Version 3 of 3", { exact: false })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("the admin-only 'Use in a new agent' link is hidden for a user account", async ({ page }) => {
    const problems = watchPage(page);
    await createFakePrompt(page, `Fake role check ${Date.now()}`);
    await expect(page.getByRole("link", { name: "All prompts" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Use in a new agent" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("deleting a prompt takes two taps and returns to the list without it", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake delete ${Date.now()}`;
    await createFakePrompt(page, name);
    await page.getByRole("button", { name: `Delete ${name} and all its versions` }).click();
    await page.getByRole("button", { name: `Confirm delete of ${name} and all its versions` }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prompts$/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Prompt Studio" })).toBeVisible();
    await expect(page.getByText(name)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an unknown prompt id shows the not-found page", async ({ page }) => {
    const problems = watchPage(page);
    const response = await page.goto(`${LIST}/no-such-prompt-e2e`);
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
