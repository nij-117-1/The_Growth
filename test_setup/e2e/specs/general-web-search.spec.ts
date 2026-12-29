import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/general/web-search", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e101");
  });

  test("the page loads, shows its heading and the first-run empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await expect(page.getByRole("heading", { name: "Web Search", level: 1 })).toBeVisible();
    await expect(page.getByText("No AI summary in between.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Find the source yourself" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the example chips are shown as buttons (not clicked, since they run a live search)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await expect(page.getByRole("button", { name: "next.js 16 caching" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "how to brew cold brew" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "EU AI Act timeline" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the search form shows its engine, result count and search controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await expect(page.getByRole("searchbox", { name: "Search query" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Search engine" })).toContainText("DuckDuckGo");
    await expect(page.getByRole("combobox", { name: "Number of results" })).toContainText("10 results");
    await expect(page.getByRole("button", { name: "Search", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("Advanced filters opens and shows region, time range and safe search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await page.getByRole("button", { name: "Advanced filters" }).click();
    await expect(page.getByRole("combobox", { name: "Region" })).toContainText("No region (global)");
    await expect(page.getByRole("combobox", { name: "Time range" })).toContainText("Any time");
    await expect(page.getByRole("combobox", { name: "Safe search" })).toContainText("Moderate");
    await expect(page.getByText("Filters apply to the whole search, including pages loaded with")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an empty query fails validation with a message, and no search runs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Enter what you want to search for" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Find the source yourself" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a query over 300 characters is rejected before any search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/web-search");
    await page.getByRole("searchbox", { name: "Search query" }).fill("a".repeat(301));
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Maximum 300 characters" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
