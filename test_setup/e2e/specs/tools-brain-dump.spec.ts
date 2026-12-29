import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/brain-dump is a temporary redirect to /personal/notes (next.config.ts). The Brain Dump page
// itself is never rendered, so these tests check the redirect and what the user lands on.
test.describe("/tools/brain-dump", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e335");
  });

  test("the route redirects to Notes and the Notes heading is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump");
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByRole("heading", { name: "Notes", level: 1, exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the old Brain Dump heading and capture box are not shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump");
    await expect(page.getByRole("heading", { name: "Notes", level: 1, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Brain Dump & Notes" })).toHaveCount(0);
    await expect(page.getByLabel("What's on your mind?")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the sub-routes for a new note and a note id also redirect to Notes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump/new");
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByRole("heading", { name: "Notes", level: 1, exact: true })).toBeVisible();
    await page.goto("/tools/brain-dump/e2e-missing-id");
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expectHealthy(page, problems);
  });
});
