import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/business", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e069");
  });

  test("the page loads with its heading, intro and a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/business");
    await expect(page.getByRole("heading", { level: 1, name: "Business and innovation" })).toBeVisible();
    await expect(page.getByText("Pick one tool to start.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "← All studios" })).toHaveAttribute("href", "/create/studio");
    await expectHealthy(page, problems);
  });

  test("the studio's own tools are listed with the right links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/business");
    await expect(page.getByRole("heading", { level: 2, name: "Business and innovation tools" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Problem finder/ })).toHaveAttribute("href", "/gym/x/studio-business-problems");
    await expect(page.getByRole("link", { name: /^Idea tester/ })).toHaveAttribute("href", "/gym/x/studio-business-idea-test");
    await expect(page.getByRole("link", { name: /^Pitch practice/ })).toHaveAttribute("href", "/gym/x/studio-business-pitch");
    await expectHealthy(page, problems);
  });

  test("the Problem finder tool opens from the studio page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/business");
    await page.getByRole("link", { name: /^Problem finder/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-business-problems$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the five common tools are listed with the right links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/business");
    await expect(page.getByRole("heading", { level: 2, name: "Also for any craft" })).toBeVisible();
    for (const [title, id] of [
      ["Learn a technique", "learn"],
      ["Daily drill", "drill"],
      ["Study a master", "master"],
      ["Make a project", "project"],
      ["Get feedback", "feedback"],
    ] as const) {
      await expect(page.getByRole("link", { name: new RegExp(`^${title}`) })).toHaveAttribute("href", `/gym/x/studio-business-${id}`);
    }
    await expectHealthy(page, problems);
  });

  test("the Daily drill common tool opens; no field form or related section is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/business");
    // Business has no field form, no music history and no "Elsewhere in the app" links.
    await expect(page.getByRole("heading", { level: 2, name: "Elsewhere in the app" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "Five tools for your field" })).toHaveCount(0);
    await page.getByRole("link", { name: /^Daily drill/ }).click();
    await expect(page).toHaveURL(/\/gym\/x\/studio-business-drill$/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
