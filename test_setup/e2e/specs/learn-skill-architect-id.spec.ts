import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake ids. The first matches no file; the second is a real tree owned by another account ("admin").
const UNKNOWN_TREE_ID = "00000000-0000-4000-8000-000000000187";
const OTHER_OWNER_TREE_ID = "4b1b71d6-e753-4929-88f6-ca5210d6ca42";

test.describe("/learn/skill-architect/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e187");
  });

  test("an unknown skill tree id shows the page-not-found state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/skill-architect/${UNKNOWN_TREE_ID}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the not-found state offers links back to the dashboard and tools", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/skill-architect/${UNKNOWN_TREE_ID}`);
    await expect(page.getByRole("link", { name: "Go to Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse tools" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a tree owned by another account is not shown to this user", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/learn/skill-architect/${OTHER_OWNER_TREE_ID}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "flask", exact: true })).toHaveCount(0);
    await expect(page.getByText("Copy checklist")).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
