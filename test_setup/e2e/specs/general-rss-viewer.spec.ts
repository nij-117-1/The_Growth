import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/general/rss/viewer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e098");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/viewer");
    await expect(page.getByRole("heading", { name: "RSS Viewer", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Viewer and Manager tabs are shown, with Viewer as the current page", async ({ page }) => {
    await page.goto("/general/rss/viewer");
    const views = page.getByRole("navigation", { name: "RSS feed views" });
    await expect(views.getByRole("link", { name: "Viewer" })).toHaveAttribute("aria-current", "page");
    await expect(views.getByRole("link", { name: "Manager" })).toBeVisible();
  });

  test("the Manager tab opens the Manager page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/viewer");
    await page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Manager" }).click();
    await expect(page).toHaveURL(/\/general\/rss\/manager/);
    await expectHealthy(page, problems);
  });

  test("a first-run account sees one-tap suggestions and a link to add its own feed", async ({ page }) => {
    await page.goto("/general/rss/viewer");
    await expect(page.getByRole("heading", { name: "No feeds yet" })).toBeVisible();
    await expect(page.getByText("Follow a blog or news site", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Follow Hacker News" })).toBeVisible();
    const addFeed = page.getByRole("link", { name: "Add your own feed" });
    await expect(addFeed).toBeVisible();
    await addFeed.click();
    await expect(page).toHaveURL(/\/general\/rss\/manager/);
  });

  test("Refresh is disabled when there are no feeds to read", async ({ page }) => {
    await page.goto("/general/rss/viewer");
    await expect(page.getByRole("heading", { name: "No feeds yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Refresh" })).toBeDisabled();
  });
});
