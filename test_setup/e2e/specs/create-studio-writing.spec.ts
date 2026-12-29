import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page never calls an AI model: it lists tools and links to them.
// The exercise pages are only opened, never started (their Generate/Ask/Send controls are not clicked).

test.describe("/create/studio/writing", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e083");
  });

  test("the page loads and shows its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/writing");
    await expect(page.getByRole("heading", { level: 1, name: "Writing", exact: true })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByText("What you write or upload goes to an AI model.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("the four writing exercises are listed with their links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/writing");
    await expect(page.getByRole("heading", { level: 2, name: "Writing tools" })).toBeVisible();
    for (const [title, id] of [
      ["Story builder", "story"],
      ["Character maker", "character"],
      ["Poetry workshop", "poetry"],
      ["Dialogue practice", "dialogue"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-writing-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with writing links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/writing");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-writing-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("writing has no music-only, any-field or elsewhere sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/writing");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Today, about 10 minutes" })).toHaveCount(0);
    await expect(page.getByLabel("Your field")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("opening the story builder shows its exercise page without starting it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/writing");
    await page.getByRole("link", { name: /^Story builder/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-writing-story$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
