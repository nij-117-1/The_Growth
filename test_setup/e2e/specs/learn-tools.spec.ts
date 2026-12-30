import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/tools", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e192");
  });

  test("the page loads and shows its heading, search and goal picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await expect(page.getByRole("heading", { name: "Learning Tools", level: 1 })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Or search tools" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What do you want to do?" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no search or goal, the full grouped directory is shown with working tool links", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await expect(page.getByRole("heading", { level: 2, name: "Plan", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Remember", exact: true })).toBeVisible();
    await expect(page.locator('main a[href="/learn/roadmap"]:has(h3)')).toBeVisible();
    await expect(page.locator('main a[href="/learn/trends"]:has(h3)')).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("searching by an everyday word narrows the directory and reports the match count", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await page.getByRole("searchbox", { name: "Or search tools" }).fill("news");
    await expect(page.locator('p[role="status"]')).toHaveText(/^\d+ matching tools?$/);
    await expect(page.locator('main a[href="/learn/trends"]:has(h3)')).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear search" })).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByRole("searchbox", { name: "Or search tools" })).toHaveValue("");
    await expect(page.getByRole("heading", { level: 2, name: "Remember", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a search with no matches shows the empty state and can be cleared", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await page.getByRole("searchbox", { name: "Or search tools" }).fill("zqxwvk");
    await expect(page.getByText(/No tools match .zqxwvk./)).toBeVisible();
    await expect(page.getByText("Try a shorter word, or clear the search to see every tool.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).first().click();
    await expect(page.getByText(/No tools match/)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("choosing a goal shows its best-first picks and Show all tools returns the directory", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    const goal = page.getByRole("button", { name: "Understand a topic" });
    await goal.click();
    await expect(goal).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('p[role="status"]')).toHaveText(/tools? for “Understand a topic”, best first/);
    await expect(page.getByRole("list").first().getByRole("link").first()).toHaveAttribute(
      "href",
      "/chat/agents?agent=builtin-explain",
    );
    await page.getByRole("button", { name: "Show all tools" }).click();
    await expect(goal).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("heading", { level: 2, name: "Plan", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the page says which subject the tools use, or invites one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await expect(page.getByText(/The tools use .+ as background\.|No master subject yet\./)).toBeVisible();
    await expect(page.getByRole("link", { name: /Change subject|Choose a subject/ })).toHaveAttribute("href", "/learn#subjects");
    await expectHealthy(page, problems);
  });

  test("the directory's jump links go to their group", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    await page.getByRole("navigation", { name: "Jump to a group" }).getByRole("link", { name: "Remember", exact: true }).click();
    await expect(page).toHaveURL(/#remember$/);
    await expect(page.getByRole("heading", { level: 2, name: "Remember", exact: true })).toBeInViewport();
    await expectHealthy(page, problems);
  });

  test("typing a search clears a chosen goal", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/tools");
    const goal = page.getByRole("button", { name: "Plan my learning" });
    await goal.click();
    await expect(goal).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("searchbox", { name: "Or search tools" }).fill("roadmap");
    await expect(goal).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator('p[role="status"]')).toHaveText(/matching tools?$/);
    await expectHealthy(page, problems);
  });
});
