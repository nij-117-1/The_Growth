import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake feed addresses on an invented host. The app stores them without fetching, and the
// spec never clicks "Check now" or "Test feed" with a real address (the sandbox has no network).
async function addFeed(page: Page, name: string, url: string, category = "Testing"): Promise<void> {
  await page.getByRole("button", { name: "Add feed", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Add feed", exact: true })).toBeVisible();
  await dialog.getByLabel("Feed URL", { exact: true }).fill(url);
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByLabel("Category", { exact: true }).fill(category);
  await dialog.getByRole("button", { name: "Add feed", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

/** Deletes a feed card through its confirmation dialog, so the account is empty again for re-runs. */
async function removeFeed(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
}

/** Removes leftover "Fake ..." feeds from earlier runs, so each test starts from an empty account. */
async function clearFakeFeeds(page: Page): Promise<void> {
  await page.goto("/general/rss/manager");
  await expect(page.getByRole("heading", { name: "RSS Manager", exact: true })).toBeVisible();
  await expect(page.getByText("Loading feeds…")).toHaveCount(0);
  for (;;) {
    const remaining = page.getByRole("button", { name: /^Delete Fake / }).first();
    if ((await remaining.count()) === 0) break;
    const label = (await remaining.getAttribute("aria-label")) ?? "";
    await removeFeed(page, label.replace(/^Delete /, ""));
  }
}

test.describe("/general/rss/manager", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e097");
    await clearFakeFeeds(page);
  });

  test.afterEach(async ({ page }) => {
    await clearFakeFeeds(page);
  });

  test("the page loads with its heading, the Viewer and Manager tabs, and an enabled Add feed button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await expect(page.getByRole("heading", { name: "RSS Manager", exact: true })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "RSS feed views" });
    await expect(tabs.getByRole("link", { name: "Manager" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("link", { name: "Viewer" })).toHaveAttribute("href", "/general/rss/viewer");
    await expect(page.getByRole("button", { name: "Add feed", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new account shows the empty state with three example feeds that prefill the add dialog", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await expect(page.getByRole("heading", { name: "No feeds configured yet" })).toBeVisible();
    for (const label of ["Hacker News", "BBC World", "NASA"]) {
      await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await page.getByRole("button", { name: "NASA", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Add feed", exact: true })).toBeVisible();
    await expect(dialog.getByLabel("Feed URL", { exact: true })).toHaveValue("https://www.nasa.gov/feed/");
    // Closed without saving, so the account stays empty for the other tests.
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });

  test("the add dialog refuses an empty form and an empty test address", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await page.getByRole("button", { name: "Add feed", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Test feed", exact: true }).click();
    await expect(dialog.getByText("Enter a feed address to test.")).toBeVisible();
    await dialog.getByRole("button", { name: "Add feed", exact: true }).click();
    await expect(dialog.getByText("Enter a valid URL")).toBeVisible();
    await expect(dialog.getByText("Name is required")).toBeVisible();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });

  test("adding a feed shows it as a card with its category and refresh interval", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await addFeed(page, "Fake Daily Gazette", "https://feeds.example.test/gazette.xml", "News");
    const card = page.locator("div.rounded-xl, div[data-slot='card']").filter({ hasText: "Fake Daily Gazette" }).first();
    await expect(card.getByText("News", { exact: true })).toBeVisible();
    await expect(card.getByText("Refreshes every 1 h", { exact: true })).toBeVisible();
    await expect(card.getByRole("link", { name: /feeds\.example\.test\/gazette\.xml/ })).toHaveAttribute("target", "_blank");
    await expectHealthy(page, problems);
    await removeFeed(page, "Fake Daily Gazette");
  });

  test("a feed can be disabled, re-enabled, and renamed through Edit", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await addFeed(page, "Fake Weekly Notes", "https://feeds.example.test/notes.xml");
    const toggle = page.getByRole("switch", { name: "Toggle Fake Weekly Notes" });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(page.getByText("Disabled", { exact: true })).toBeVisible();
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await expect(page.getByText("Disabled", { exact: true })).toBeHidden();
    await expect(toggle).toBeChecked();

    await page.getByRole("button", { name: "Edit Fake Weekly Notes" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Edit feed", exact: true })).toBeVisible();
    await expect(dialog.getByLabel("Name", { exact: true })).toHaveValue("Fake Weekly Notes");
    await dialog.getByLabel("Name", { exact: true }).fill("Fake Renamed Notes");
    await dialog.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { name: "Fake Renamed Notes", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
    await removeFeed(page, "Fake Renamed Notes");
  });

  test("deleting a feed asks for confirmation; Cancel keeps it and Delete removes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/rss/manager");
    await addFeed(page, "Fake Removable Feed", "https://feeds.example.test/removable.xml");
    await page.getByRole("button", { name: "Delete Fake Removable Feed" }).click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm.getByRole("heading", { name: /Delete “Fake Removable Feed”\?/ })).toBeVisible();
    await confirm.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByRole("heading", { name: "Fake Removable Feed", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Delete Fake Removable Feed" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Fake Removable Feed", exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
