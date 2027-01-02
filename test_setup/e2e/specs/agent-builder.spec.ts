import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const FAKE_AGENT = "Harbour Quiz Buddy";

/** Deletes this spec's fake agent (two taps each) so the shared fake account starts empty. */
async function removeFakeAgents(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/agent-builder/setup");
  for (let attempt = 0; attempt < 10; attempt++) {
    const deleteButtons = page.getByRole("button", { name: new RegExp(`^Delete ${FAKE_AGENT}`) });
    const before = await deleteButtons.count();
    if (before === 0) return;
    await deleteButtons.first().click();
    await page.getByRole("button", { name: new RegExp(`^Confirm delete of ${FAKE_AGENT}`) }).click();
    await expect(deleteButtons).toHaveCount(before - 1, { timeout: 20_000 });
  }
}

test.describe("/agent-builder", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e008");
    await removeFakeAgents(page);
  });

  test("the route redirects a learner to My agents or chat, and the page loads", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder");
    await expect(page).toHaveURL(/\/agent-builder\/setup$|\/chat\/agents/, { timeout: 20_000 });
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state explains the three steps and offers ways to start", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await expect(page.getByRole("heading", { name: "Agents", exact: true })).toBeVisible();
    await expect(page.getByText("Describe it", { exact: false })).toBeVisible();
    await expect(page.getByText("Test it", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Use it", { exact: false }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Build with AI/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /New persona/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /New agent/ })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the sidebar lists the Build and Use pages, and no Admin pages for a learner", async ({ page }) => {
    await page.goto("/agent-builder/setup");
    const nav = page.getByRole("navigation", { name: "Agent Builder navigation" });
    await expect(nav).toBeVisible();
    for (const label of ["My agents", "Agents by skill", "Prebuilt agents", "Prompt Studio", "Skill Studio", "Remote agents", "Agent memory", "My profile", "Skill notes", "Agent noticeboard"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "Approvals" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Traces" })).toHaveCount(0);
  });

  test("the sidebar opens Prebuilt agents with its ready-made list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await page.getByRole("navigation", { name: "Agent Builder navigation" }).getByRole("link", { name: "Prebuilt agents" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/prebuilt/);
    await expect(page.getByRole("heading", { level: 1, name: "Prebuilt agents", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a learner cannot open the admin-only Traces page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/traces");
    await expect(page.getByText("Only administrators can view traces.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a learner creates an agent with fake details and sees it in My agents", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await page.getByRole("link", { name: /New agent/ }).click();
    await page.getByRole("textbox", { name: "Name", exact: true }).fill("Harbour Quiz Buddy");
    await page.getByRole("navigation", { name: "Agent settings" }).getByRole("button", { name: /^Instructions/ }).click();
    await page.locator("#agent-instructions").fill("Ask one short quiz question at a time about harbour facts.");
    await page.getByRole("button", { name: "Create agent" }).click();
    await expect(page).toHaveURL(/\/agent-builder\/setup\/my-/);
    await page.goto("/agent-builder/setup");
    await expect(page.getByRole("heading", { name: "Harbour Quiz Buddy" }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);

    // Clean up the fake agent so the shared account returns to its empty state.
    await removeFakeAgents(page);
    await expect(page.getByText("Describe it", { exact: false })).toBeVisible();
  });
});
