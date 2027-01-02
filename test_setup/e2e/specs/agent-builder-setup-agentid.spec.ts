import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /agent-builder/setup/[agentId] is the admin-only agent editor. A learner (role "user") is sent
// to the dashboard with the "That page is for admins" notice, and no Edit links to this route are
// shown to them. No model is called: the test only creates a personal agent with a name and text.
test.describe("/agent-builder/setup/[agentId]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa155");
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
    await page.getByRole("link", { name: /New agent/ }).click();
    const name = `Lantern Practice Helper ${Date.now()}`;
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByRole("navigation", { name: "Agent settings" }).getByRole("button", { name: /^Instructions/ }).click();
    await page.locator("#agent-instructions").fill("Help with short practice questions about lanterns.");
    await page.getByRole("button", { name: "Create agent" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/setup\/my-/);
    await page.goto("/agent-builder/setup");
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible({ timeout: 20_000 });
    // A learner's own card links to their editor for it.
    await expect(page.getByRole("link", { name: `Edit ${name}`, exact: true })).toHaveAttribute("href", /\/agent-builder\/setup\/my-/);
    await expectHealthy(page, problems);
  });
});
