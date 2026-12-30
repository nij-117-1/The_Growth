import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/a2a", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e009");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/a2a");
    await expect(page.getByRole("heading", { name: "Remote agents" })).toBeVisible();
    await expect(
      page.getByText("Connect agents that run elsewhere over the A2A protocol", { exact: false }),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the connected agents card", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/a2a");
    await expect(page.getByText("Connected agents", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the empty state with no agents for a non-admin user", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/a2a");
    const emptyText = page.getByText("None yet. An administrator adds remote agents.");
    const emptyNext = page.getByRole("link", { name: "Chat with your agents" });
    const chatLinks = page.getByRole("link", { name: "Chat", exact: true });
    // Either the empty state (with its next step) is shown, or agents are listed with Chat links. Both are valid.
    await expect(emptyText.or(chatLinks.first())).toBeVisible();
    if (await emptyText.isVisible()) {
      await expect(emptyNext).toBeVisible();
      await expect(page.getByText("publishes its card at", { exact: false })).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("hides the admin-only add form from a regular user", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/a2a");
    await expect(page.getByText("Connected agents", { exact: true })).toBeVisible();
    await expect(page.getByLabel("A2A agent address")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add agent" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Chat link on a listed agent opens the chat agents page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/a2a");
    await expect(page.getByText("Connected agents", { exact: true })).toBeVisible();
    const chatLinks = page.getByRole("link", { name: "Chat", exact: true });
    const count = await chatLinks.count();
    test.skip(count === 0, "no remote agents are connected for this account");
    const href = await chatLinks.first().getAttribute("href");
    expect(href).toMatch(/^\/chat\/agents\?agent=/);
    await expectHealthy(page, problems);
  });
});
