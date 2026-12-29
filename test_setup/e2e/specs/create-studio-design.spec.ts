import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page never calls an AI model: it lists tools and links to them.
// The exercise pages are only opened, never started (their Generate/Ask/Send controls are not clicked).

test.describe("/create/studio/design", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e072");
  });

  test("the page loads and shows its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/design");
    await expect(page.getByRole("heading", { level: 1, name: "Design" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("the three design tools are listed with their exercise links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/design");
    await expect(page.getByRole("heading", { level: 2, name: "Design tools" })).toBeVisible();
    for (const [title, id] of [
      ["Layout and type trainer", "layout"],
      ["Design critique", "critique"],
      ["Redesign challenge", "redesign"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-design-${id}`);
    }
    // Design has no browser tools and no cross-area links, so those sections must not appear.
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with design links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/design");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-design-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("opening the layout trainer shows its exercise page without starting it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/design");
    await page.getByRole("link", { name: /^Layout and type trainer/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-design-layout$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to all studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/design");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio$/);
    await expect(page.getByRole("heading", { level: 1, name: "Craft Studios" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
