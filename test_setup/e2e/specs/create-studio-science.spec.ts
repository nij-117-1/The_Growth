import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page never calls an AI model: it lists tools and links to them.
// The exercise pages are only opened, never started (their Generate/Ask/Send controls are not clicked).
// The science studio has no tabs, no field form, no browser tools, no cross-area links and no empty state.

test.describe("/create/studio/science", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e082");
  });

  test("the page loads and shows its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/science");
    await expect(page.getByRole("heading", { level: 1, name: "Science and technology" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    // Only the "Any other field" form has a text box; the fixed science studio must not show it.
    await expect(page.getByLabel("Practising something else? Type any field")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the three science tools are listed with their exercise links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/science");
    await expect(page.getByRole("heading", { level: 2, name: "Science and technology tools" })).toBeVisible();
    for (const [title, id] of [
      ["Hypothesis maker", "hypothesis"],
      ["Experiment designer", "experiment"],
      ["Invention lab", "invention"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-science-${id}`);
    }
    // Science has no browser tools and no cross-area links, so that section must not appear.
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with science links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/science");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-science-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("opening the hypothesis maker shows its exercise page without starting it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/science");
    await page.getByRole("link", { name: /^Hypothesis maker/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-science-hypothesis$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to Craft Studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/science");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/?$/);
    await expect(page.getByRole("heading", { level: 1, name: "Craft Studios" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
