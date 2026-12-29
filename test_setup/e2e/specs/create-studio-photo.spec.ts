import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. This page never calls an AI model: it only lists tools and links to them.

test.describe("/create/studio/photo", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e079");
  });

  test("the page loads and shows its heading, intro and the three tool sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    await expect(page.getByRole("heading", { name: "Photo and film", level: 1 })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Photo and film tools", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Elsewhere in the app", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Also for any craft", level: 2 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists the four photo and film tools with their links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    const section = page.getByRole("region", { name: "Photo and film tools" });
    const tools = [
      { name: /^Composition trainer/, href: "/gym/x/studio-photo-composition" },
      { name: /^Shot planner/, href: "/gym/x/studio-photo-shots" },
      { name: /^Visual story/, href: "/gym/x/studio-photo-story" },
      { name: /^Editing practice/, href: "/gym/x/studio-photo-editing" },
    ];
    for (const tool of tools) {
      await expect(section.getByRole("link", { name: tool.name })).toHaveAttribute("href", tool.href);
    }
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed for this studio and link to their pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    const section = page.getByRole("region", { name: "Also for any craft" });
    const tools = [
      { name: /^Learn a technique/, href: "/gym/x/studio-photo-learn" },
      { name: /^Daily drill/, href: "/gym/x/studio-photo-drill" },
      { name: /^Study a master/, href: "/gym/x/studio-photo-master" },
      { name: /^Make a project/, href: "/gym/x/studio-photo-project" },
      { name: /^Get feedback/, href: "/gym/x/studio-photo-feedback" },
    ];
    for (const tool of tools) {
      await expect(section.getByRole("link", { name: tool.name })).toHaveAttribute("href", tool.href);
    }
    await expectHealthy(page, problems);
  });

  test("the elsewhere section links to Observation Trainer", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    const section = page.getByRole("region", { name: "Elsewhere in the app" });
    await expect(section.getByRole("link", { name: /^Observation Trainer/ })).toHaveAttribute("href", "/think/observation-trainer");
    await expectHealthy(page, problems);
  });

  test("opening Composition trainer shows its exercise page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    await page.getByRole("link", { name: /^Composition trainer/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-photo-composition$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to all studios", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/photo");
    await page.getByRole("link", { name: "← All studios" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/?$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Craft Studios", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
