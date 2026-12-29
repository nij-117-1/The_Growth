import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/utilities", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e348");
  });

  test("the page loads and shows its heading and utility count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/utilities");
    await expect(page.getByRole("heading", { name: "Utilities", level: 1 })).toBeVisible();
    await expect(page.getByText("9 utilities in 5 groups", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("all five groups are shown with their utility cards and links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/utilities");
    for (const label of ["Visual", "Content", "Speech", "Search", "Reading"]) {
      await expect(page.getByRole("heading", { level: 2, name: label, exact: true })).toBeVisible();
    }
    await expect(page.locator('main a[href="/general/vision"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/diagram"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/charts"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/ai-detector"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/markdown-viewer"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/live-transcription"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/text-to-speech"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/web-search"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/general/rss"]:has(h3)')).toBeVisible();
    await expect(page.getByText("Open tool")).toHaveCount(9);
    await expectHealthy(page, problems);
  });

  test("the group jump bar links to each group", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/utilities");
    for (const id of ["visual", "content", "speech", "search", "reading"]) {
      await expect(page.locator(`main nav a[href="#${id}"]`).first()).toBeVisible();
    }
    await page.locator('main nav a[href="#reading"]').first().click();
    await expect(page.locator('main a[href="/general/rss"]:has(h3)')).toBeInViewport();
    await expectHealthy(page, problems);
  });

  test("a utility card opens its tool page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/utilities");
    await page.locator('main a[href="/general/markdown-viewer"]:has(h3)').click();
    await expect(page).toHaveURL(/\/general\/markdown-viewer/);
    await expectHealthy(page, problems);
  });

  test("the page has no sign-in or empty-state prompt for a signed-in user", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/utilities");
    await expect(page.getByRole("heading", { name: "Utilities", level: 1 })).toBeVisible();
    await expect(page.getByText("No utilities", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
