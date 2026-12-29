import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/remember/memory-revision/sets", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e282");
  });

  test("the saved sets page loads and shows its heading and description", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    await expect(page.getByRole("heading", { level: 1, name: "Spaced Revision" })).toBeVisible();
    await expect(
      page.getByText("Test yourself on your saved mnemonic sets just before you would forget them."),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the count line shows the saved and due totals", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    await expect(page.getByRole("status").filter({ hasText: /^\d+ saved · \d+ due for revision$/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no saved sets, the empty state and create links are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    // e2e282 has no saved sets in the seeded data, so the list must be empty.
    await expect(page.getByRole("status")).toHaveText("0 saved · 0 due for revision");
    await expect(page.getByText("No saved sets yet")).toBeVisible();
    await expect(
      page.getByText("Create mnemonics, then choose “Save for revision” to keep them here."),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Create a set" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create a set" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "Create mnemonics", exact: true }).last()).toBeVisible();
    // No links to individual saved sets (the sidebar and tabs have no set ids in their links).
    await expect(page.locator('a[href^="/remember/memory-revision/"]:not([href$="/sets"])')).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the empty-state create link opens the mnemonic helper", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    await page.getByRole("link", { name: "Create mnemonics", exact: true }).last().click();
    await expect(page).toHaveURL(/\/remember\/memory-helper$/);
    await expectHealthy(page, problems);
  });

  test("the header Create a set link opens the mnemonic helper", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-revision/sets");
    await page.getByRole("link", { name: "Create a set" }).click();
    await expect(page).toHaveURL(/\/remember\/memory-helper$/);
    await expectHealthy(page, problems);
  });
});
