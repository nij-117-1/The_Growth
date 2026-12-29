import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page never calls an AI model: it lists tools and links to them.
// The exercise pages are only opened, never started (their Generate/Ask/Send controls are not clicked).
// Performance has no browser tools and no related tools, so there is no "Elsewhere in the app" section.
// The page has no empty state and no per-user data.

test.describe("/create/studio/performance", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e078");
  });

  test("the page loads and shows its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/performance");
    await expect(page.getByRole("heading", { level: 1, name: "Performance" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("the four performance tools are listed with their exercise links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/performance");
    await expect(page.getByRole("heading", { level: 2, name: "Performance tools" })).toBeVisible();
    for (const [title, id] of [
      ["Acting scenes", "acting"],
      ["Improv", "improv"],
      ["Dance ideas", "dance"],
      ["Stage presence", "presence"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-performance-${id}`);
    }
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with performance links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/performance");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-performance-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("opening Acting scenes shows its exercise page without starting it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/performance");
    await page.getByRole("link", { name: /^Acting scenes/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-performance-acting$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to all studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/performance");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio$/);
    await expect(page.getByRole("heading", { level: 1, name: "Craft Studios" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
