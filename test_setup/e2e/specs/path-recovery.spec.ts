import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/path/recovery", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e238");
  });

  test("the page loads and shows its heading, advice and history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await expect(page.getByRole("heading", { name: "Body and recovery", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Log today" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your last 7 days" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Weekly load" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your entries" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save today" })).toBeEnabled();
    await expect(page.getByRole("link", { name: /Sleep times, timers and water are on the Body page/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("saving today's log shows it in your entries and in the last 7 days", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await page.getByLabel("Hours of sleep").fill("7.5");
    await page.getByRole("group", { name: "Energy" }).getByText("4", { exact: true }).click();
    await page.getByRole("group", { name: "Stress" }).getByText("2", { exact: true }).click();
    await page.getByRole("button", { name: "Save today" }).click();

    const saved = page.getByRole("status");
    await expect(saved).toContainText("Saved.");
    await expect(page.getByRole("heading", { name: "Your entries" })).toBeVisible();
    const firstEntry = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^Edit entry for/ }) }).first();
    await expect(firstEntry).toContainText("Sleep 7.5 h");
    await expect(firstEntry).toContainText("Energy 4/5");
    await expect(page.getByRole("heading", { name: "Your last 7 days" }).locator("..")).toContainText("Sleep 7.5 h");
    await expectHealthy(page, problems);
  });

  test("Edit loads a saved entry back into the form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await page.getByLabel("Hours of sleep").fill("6.5");
    await page.getByRole("button", { name: "Save today" }).click();
    await expect(page.getByRole("status")).toContainText("Saved.");

    await page.getByRole("button", { name: /^Edit entry for/ }).first().click();
    await expect(page.getByLabel("Hours of sleep")).toHaveValue("6.5");
    await expect(page.getByText("You already logged this day. Saving replaces that entry.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Download offers a spreadsheet file named by day", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await expect(page.getByRole("heading", { name: "Your entries" })).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download (spreadsheet file)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^body-log-\d{4}-\d{2}-\d{2}\.csv$/);
    await expectHealthy(page, problems);
  });

  test("Delete entry needs a second tap and leaves the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await page.getByLabel("Hours of sleep").fill("8");
    await page.getByRole("button", { name: "Save today" }).click();
    await expect(page.getByRole("status")).toContainText("Saved.");

    // First tap arms the button, second tap deletes.
    await page.getByRole("button", { name: /^Delete entry for/ }).first().click();
    await expect(page.getByRole("button", { name: /^Tap again to delete/ }).first()).toBeVisible();
    await page.getByRole("button", { name: /^Tap again to delete/ }).first().click();
    await expect(page.getByRole("status")).toContainText("Deleted the entry for");
    await expect(page.getByText("No entries yet. Your first one appears here after you save it.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Delete all entries needs a second tap and shows the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/recovery");
    await page.getByLabel("Hours of sleep").fill("7");
    await page.getByRole("button", { name: "Save today" }).click();
    await expect(page.getByRole("status")).toContainText("Saved.");

    await page.getByRole("button", { name: "Delete all entries" }).click();
    await expect(page.getByRole("button", { name: /^Tap again to delete all \d+ body log entries$/ })).toBeVisible();
    await page.getByRole("button", { name: /^Tap again to delete all \d+ body log entries$/ }).click();
    await expect(page.getByText("All body log entries were deleted.")).toBeVisible();
    await expect(page.getByText("No entries yet. Your first one appears here after you save it.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
