import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/prompts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, process.env.E2E_ACCOUNT ?? "e2e017");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prompts");
    await expect(page.getByRole("heading", { name: "Prompt Studio" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists saved prompts, or shows the empty state, with a New prompt button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prompts");
    await expect(page.getByRole("button", { name: "New prompt" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New prompt" })).toBeEnabled();
    const empty = page.getByText("Start from an example", { exact: true });
    if (await empty.isVisible()) {
      await expect(page.getByText("No prompts yet.", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Use this example" }).first()).toBeEnabled();
    } else {
      await expect(page.getByText(/^\d+ saved\.$/)).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the New prompt form opens with Name, What it is for and Prompt fields", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/prompts");
    await page.getByRole("button", { name: "New prompt" }).click();
    await expect(page.getByText("New prompt", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
    await expect(page.getByLabel("What it is for", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Prompt", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create prompt" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("creating a prompt opens it at version 1 and it appears in the list", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake tone ${Date.now()}`;
    await page.goto("/agent-builder/prompts");
    await page.getByRole("button", { name: "New prompt" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("What it is for", { exact: true }).fill("Sample replies for a made-up help desk");
    await page.getByLabel("Prompt", { exact: true }).fill("You are a calm sample agent. Keep answers short.");
    await page.getByRole("button", { name: "Create prompt" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prompts\/[^/]+$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: name })).toBeVisible();
    await expect(page.getByText(/^Version 1 of 1 /)).toBeVisible();
    await expect(page.getByRole("link", { name: "All prompts" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("saving an edit adds version 2 and history lists both versions", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake edit ${Date.now()}`;
    await page.goto("/agent-builder/prompts");
    await page.getByRole("button", { name: "New prompt" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Prompt", { exact: true }).fill("First draft of a made-up prompt.");
    await page.getByRole("button", { name: "Create prompt" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prompts\/[^/]+$/, { timeout: 20_000 });

    const prompt = page.getByLabel("Prompt", { exact: true });
    await prompt.fill("Second draft, now with a refund rule for fake orders.");
    await page.getByLabel("What changed? (optional)").fill("Added refund rule");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("v1", { exact: true })).toBeVisible();
    // The current version's badge also reads "Current", so match the start of the text.
    await expect(page.getByText(/^v2/).first()).toBeVisible();
    await expect(page.getByText("Added refund rule", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("viewing an older version is read-only and offers Restore", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake restore ${Date.now()}`;
    await page.goto("/agent-builder/prompts");
    await page.getByRole("button", { name: "New prompt" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Prompt", { exact: true }).fill("Original sample wording.");
    await page.getByRole("button", { name: "Create prompt" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prompts\/[^/]+$/, { timeout: 20_000 });

    await page.getByLabel("Prompt", { exact: true }).fill("Changed sample wording.");
    await page.getByRole("button", { name: "Save as new version" }).click();
    await expect(page.getByText(/^Version 2 of 2 /)).toBeVisible({ timeout: 15_000 });

    // The version list is newest first, so v1 is the last View button.
    await page.getByRole("button", { name: "View" }).last().click();
    await expect(page.getByText("Version 1 (read-only)", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Restore this version" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the Use in a new agent shortcut is hidden for a non-admin user", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Fake role ${Date.now()}`;
    await page.goto("/agent-builder/prompts");
    await page.getByRole("button", { name: "New prompt" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Prompt", { exact: true }).fill("Role check sample.");
    await page.getByRole("button", { name: "Create prompt" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prompts\/[^/]+$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: name })).toBeVisible();
    await expect(page.getByRole("link", { name: "Use in a new agent" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
