import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake feed used by the filter test. The address is a reserved .test name, so it never resolves.
const FAKE_FEED = { name: "Harbor Daily Test", url: "https://feeds.example.test/harbor-daily.xml", category: "Briefs" };

test.describe("/general/rss", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e096");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss");
    await expect(page).toHaveURL(/\/general\/rss\/viewer$/);
    await expect(page.getByRole("heading", { name: "RSS Viewer" })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "RSS feed views" });
    await expect(tabs.getByRole("link", { name: "Viewer" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("link", { name: "Manager" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Manager tab opens the feed manager and the Viewer tab returns", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/viewer");
    await expect(page.getByRole("heading", { name: "RSS Viewer" })).toBeVisible();

    await page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Manager" }).click();
    await expect(page).toHaveURL(/\/general\/rss\/manager$/);
    await expect(page.getByRole("heading", { name: "RSS Manager" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Manager" })).toHaveAttribute("aria-current", "page");

    await page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Viewer" }).click();
    await expect(page).toHaveURL(/\/general\/rss\/viewer$/);
    await expect(page.getByRole("heading", { name: "RSS Viewer" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state offers to add a feed and the Refresh button is present", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/viewer");
    await expect(page.getByRole("heading", { name: "No feeds yet" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Follow Hacker News" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add your own feed" })).toHaveAttribute("href", "/general/rss/manager");
    // Refresh would fetch real feed addresses, so it is only checked for presence.
    await expect(page.getByRole("button", { name: "Refresh" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a feed added in the Manager appears in the Viewer filters, then is removed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await page.getByRole("button", { name: "Add feed", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Add feed" })).toBeVisible();
    await dialog.getByLabel("Feed URL").fill(FAKE_FEED.url);
    await dialog.getByLabel("Name", { exact: true }).fill(FAKE_FEED.name);
    await dialog.getByLabel("Category").fill(FAKE_FEED.category);
    // "Test feed" would fetch the address, so it is not clicked. Save only.
    await dialog.getByRole("button", { name: "Add feed", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: FAKE_FEED.name })).toBeVisible();

    await page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Viewer" }).click();
    await expect(page.getByRole("heading", { name: "RSS Viewer" })).toBeVisible();
    await expect(page.getByLabel("Feed", { exact: true })).toBeVisible();
    await page.getByLabel("Feed", { exact: true }).click();
    await expect(page.getByRole("option", { name: FAKE_FEED.name })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByLabel("Category", { exact: true }).click();
    await expect(page.getByRole("option", { name: FAKE_FEED.category })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByPlaceholder("Search articles…").fill("harbor");
    await expect(page.getByPlaceholder("Search articles…")).toHaveValue("harbor");
    await expectHealthy(page, problems);

    // Clean up the fake feed so the first-run state is back for the next run.
    await page.getByRole("navigation", { name: "RSS feed views" }).getByRole("link", { name: "Manager" }).click();
    await expect(page.getByRole("heading", { name: FAKE_FEED.name })).toBeVisible();
    await page.getByRole("button", { name: `Delete ${FAKE_FEED.name}` }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("heading", { name: FAKE_FEED.name })).toHaveCount(0);
  });
});
