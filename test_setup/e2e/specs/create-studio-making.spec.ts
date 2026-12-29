import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page never calls an AI model: it lists tools and links to them.
// The exercise pages are only opened, never started (their Generate/Ask/Send controls are not clicked).
// The making studio has no tabs, no agent picker and no empty state; it is a fixed list of tools.

test.describe("/create/studio/making", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e075");
  });

  test("the page loads and shows its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/making");
    await expect(page.getByRole("heading", { level: 1, name: "Making" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("the five making tools are listed with their exercise links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/making");
    await expect(page.getByRole("heading", { level: 2, name: "Making tools" })).toBeVisible();
    for (const [title, id] of [
      ["Cooking", "cooking"],
      ["Home care", "home"],
      ["Crafts", "crafts"],
      ["Fashion", "fashion"],
      ["Woodwork", "woodwork"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-making-${id}`);
    }
    // Making has no browser tools and no cross-area links, so that section must not appear.
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with making links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/making");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-making-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("opening the cooking tool shows its exercise page without starting it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/making");
    await page.getByRole("link", { name: /^Cooking/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-making-cooking$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to Craft Studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/making");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/?$/);
    await expect(page.getByRole("heading", { level: 1, name: "Craft Studios" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
