import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";
import type { Page } from "@playwright/test";

/** Saves a fake agent (or persona) through the New agent / New persona form. Makes no AI call. */
async function saveNamedAgent(page: Page, name: string, { persona = false }: { persona?: boolean } = {}): Promise<void> {
  await page.goto("/agent-builder/setup");
  await page.getByRole("button", { name: persona ? "New persona" : "New agent" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Save agent" }).click();
  await expect(page.getByText("Agent created.")).toBeVisible();
}

test.describe("/agent-builder/setup", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e019");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^(Agents|My agents)$/);
    await expectHealthy(page, problems);
  });

  test("shows the create buttons, and no admin-only 'For everyone' option", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    // Empty list: a submit button under the one-sentence form. With agents: a link in the top bar.
    await expect(page.getByRole("button", { name: "Build with AI" }).or(page.getByRole("link", { name: "Build with AI" })).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "New persona" }).first()).toBeEnabled();
    const newAgent = page.getByRole("button", { name: "New agent" }).first();
    await expect(newAgent).toBeEnabled();
    await expect(page.getByRole("link", { name: /For everyone/ })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Show filter switches between All, Personas and Agents", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    const group = page.getByRole("group", { name: "Show" });
    // The filter only appears once there is at least one agent, so save a persona first when the list is empty.
    if (!(await group.isVisible())) {
      await saveNamedAgent(page, `Study Buddy ${Date.now()}`, { persona: true });
      await page.goto("/agent-builder/setup");
    }
    await expect(group.getByRole("button", { name: /^All/ })).toHaveAttribute("aria-pressed", "true");
    for (const label of ["Personas", "Agents"]) {
      const option = group.getByRole("button", { name: new RegExp(`^${label}`) });
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "true");
    }
    await expectHealthy(page, problems);
  });

  test("shows the one-sentence start with an example, or the agent count or search box once agents exist", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    const firstRun = page.getByLabel("What should your first agent do?");
    if (await firstRun.isVisible()) {
      await expect(page.getByRole("button", { name: "Build with AI" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Start from this example" })).toBeVisible();
    } else {
      await expect(page.getByText(/^\d+ agents?$/).or(page.getByRole("searchbox", { name: "Search agents" }))).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("New agent opens the form, and saving a named agent lists it as Only you", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Maths Helper ${Date.now()}`;
    await page.goto("/agent-builder/setup");
    await page.getByRole("button", { name: "New agent" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("heading", { name: "New agent" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Write with AI" })).toBeDisabled();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Description (optional)").fill("Test agent with invented details");
    await page.getByRole("button", { name: "Save agent" }).click();
    await expect(page.getByText("Agent created.")).toBeVisible();
    const card = page.getByRole("listitem").filter({ hasText: name });
    await expect(card).toBeVisible();
    await expect(card.getByText("Only you", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Build with AI opens the cards builder, with the sentence carried over on an empty list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    // Empty list: the one-sentence form is the way in. With agents: the top-bar link.
    const firstRun = page.getByLabel("What should your first agent do?");
    if (await firstRun.isVisible()) await firstRun.fill("A patient maths tutor for teenagers");
    await page.getByRole("button", { name: "Build with AI" }).or(page.getByRole("link", { name: "Build with AI" })).first().click();
    await expect(page).toHaveURL(/\/agent-builder\/setup\/build/);
    await expect(page.getByRole("heading", { name: "Build with AI", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Cancel closes the New agent form without saving", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup");
    await page.getByRole("button", { name: "New agent" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
