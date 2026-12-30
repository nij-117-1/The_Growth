import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/practice", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e269");
  });

  test("the page loads and shows its heading and search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search practice tools" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("every group heading and its tools are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    for (const group of ["Speak & persuade", "Communication", "Test what you know", "Think & decide", "Build a physical or creative skill"]) {
      await expect(page.getByRole("heading", { level: 2, name: group })).toBeVisible();
    }
    await expect(page.getByRole("region", { name: "Speak & persuade" }).getByRole("link", { name: /Say It Straight/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Test what you know" }).getByRole("link", { name: /MCQ Generator/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Build a physical or creative skill" }).getByRole("link", { name: /Boxing Coach/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a group filter shows only that group, and All brings everything back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    const filters = page.getByRole("group", { name: "Show a group" });
    await filters.getByRole("button", { name: "Test what you know" }).click();
    await expect(filters.getByRole("button", { name: "Test what you know" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 2, name: "Test what you know" })).toBeVisible();
    await expect(page.getByRole("link", { name: /MCQ Generator/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Speak & persuade" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Speak & persuade" })).toHaveCount(0);

    await filters.getByRole("button", { name: "All" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Speak & persuade" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("searching by a goal finds the matching tool and counts it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    const search = page.getByRole("searchbox", { name: "Search practice tools" });
    await search.fill("salary");
    await expect(page.getByRole("link", { name: /Negotiation Practice/ })).toBeVisible();
    await expect(page.locator('p[role="status"]')).toHaveText(/\d+ tools? found/);

    await search.fill("quiz");
    await expect(page.getByRole("link", { name: /MCQ Generator/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a search with no match shows the empty state, and Show all tools clears it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    const search = page.getByRole("searchbox", { name: "Search practice tools" });
    await search.fill("zzqxv");
    await expect(page.getByText("No tool matches “zzqxv”.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Show all tools" }).click();
    await expect(search).toHaveValue("");
    await expect(page.getByRole("heading", { level: 2, name: "Speak & persuade" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a tool opened from Practice is offered under Pick up again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/practice");
    await page.getByRole("region", { name: "Speak & persuade" }).getByRole("link", { name: /Say It Straight/ }).click();
    await expect(page).toHaveURL(/\/communicate\/clarity-trainer/);
    await page.goBack();
    await expect(page).toHaveURL(/\/practice/);
    const recent = page.getByRole("region", { name: "Pick up again" });
    await expect(recent).toBeVisible();
    await expect(recent.getByRole("link", { name: /Say It Straight/ })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
