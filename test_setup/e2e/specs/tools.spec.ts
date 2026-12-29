import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/tools", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e334");
  });

  test("the page loads and shows its heading and tool count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await expect(page.getByRole("heading", { name: "Tools", level: 1 })).toBeVisible();
    await expect(page.getByText("5 tools in 2 groups", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("both groups are shown with their tool cards and links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await expect(page.getByRole("heading", { level: 2, name: "Lifestyle", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Everyday life", exact: true })).toBeVisible();
    await expect(page.locator('main a[href="/personal/food-diary"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/personal/ingredients"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/personal/nutrition"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/personal/recipe-finder"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/personal/trip-checklist"]:has(h3)')).toBeVisible();
    await expect(page.getByText("Open tool")).toHaveCount(5);
    await expectHealthy(page, problems);
  });

  test("the group jump bar links to each group", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await expect(page.locator('main a[href="#lifestyle"]').first()).toBeVisible();
    await expect(page.locator('main a[href="#everyday"]').first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a tool card opens its tool page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await page.locator('main a[href="/personal/trip-checklist"]:has(h3)').click();
    await expect(page).toHaveURL(/\/personal\/trip-checklist/);
    await expectHealthy(page, problems);
  });

  test("the New here link points to Notes", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await expect(page.getByRole("link", { name: "Start with Notes" })).toHaveAttribute("href", "/personal/notes");
    await expectHealthy(page, problems);
  });
});
