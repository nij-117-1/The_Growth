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
    await expect(page.locator("section a:has(h3)")).toHaveCount(5);
    await expectHealthy(page, problems);
  });

  test("the group filter shows one group, and All brings everything back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    const filters = page.getByRole("group", { name: "Show a group" });
    await filters.getByRole("button", { name: "Everyday life" }).click();
    await expect(filters.getByRole("button", { name: "Everyday life" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Everyday life", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Lifestyle", exact: true })).toHaveCount(0);
    await filters.getByRole("button", { name: "All" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Lifestyle", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a tool opened from Tools is offered under Pick up again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools");
    await page.locator('section a[href="/personal/trip-checklist"]').first().click();
    await expect(page).toHaveURL(/\/personal\/trip-checklist/);
    await page.goBack();
    const recent = page.getByRole("region", { name: "Pick up again" });
    await expect(recent.getByRole("link", { name: /Trip checklist/ })).toBeVisible();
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
