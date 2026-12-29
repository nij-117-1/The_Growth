import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /agent-builder/setup/[agentId] is the admin-only agent editor. A learner (role "user") is sent
// to the dashboard with the "That page is for admins" notice, and no Edit links to this route are
// shown to them. No model is called: the test only creates a personal agent with a name and text.
test.describe("/agent-builder/setup/[agentId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e020");
  });

  test("a learner opening an agent editor is sent to the dashboard with the admin notice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/agent-fake-quiz-0001");
    await expect(page).toHaveURL(/\/dashboard\?denied=admin/, { timeout: 20_000 });
    await expect(page.getByText("That page is for admins. Ask one if you need access.")).toBeVisible();
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown agent id gives the same admin redirect, not a not-found page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/does-not-exist-xyz");
    await expect(page).toHaveURL(/\/dashboard\?denied=admin/, { timeout: 20_000 });
    await expect(page.getByText("That page is for admins. Ask one if you need access.")).toBeVisible();
    await expect(page.getByText(/not found/i)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a learner creates a personal agent and gets no Edit link to the editor", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await expect(page.getByRole("heading", { name: "Agents", exact: true })).toBeVisible();
    await page.getByRole("button", { name: /New agent/ }).click();
    const name = `Lantern Practice Helper ${Date.now()}`;
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Instructions", { exact: false }).first().fill("Help with short practice questions about lanterns.");
    await page.getByRole("button", { name: "Save agent", exact: true }).click();
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    // A learner's personal card has an Edit button (opens the dialog), but no link to the admin editor.
    await expect(page.getByRole("link", { name: `Edit ${name}`, exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: `Edit ${name}`, exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
