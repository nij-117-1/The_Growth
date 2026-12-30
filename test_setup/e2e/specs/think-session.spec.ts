import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/session", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e331");
    await page.goto("/think/session");
  });

  test("shows the heading, the three steps and one start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Daily brain session" })).toBeVisible();
    await expect(page.getByText(/Missed a day\? Just carry on\./)).toBeVisible();
    const steps = page.getByRole("list", { name: "Today's steps" });
    for (const title of ["Review what is due", "One memory exercise", "One thinking drill"]) {
      await expect(steps.getByText(title)).toBeVisible();
    }
    await expect(steps.getByRole("link", { name: /^Start: / })).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Last 14 days" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the steps link straight to practice pages", async ({ page }) => {
    const steps = page.getByRole("list", { name: "Today's steps" });
    const step = (title: string) => steps.getByRole("listitem").filter({ hasText: title }).getByRole("link").first();
    await expect(step("Review what is due")).toHaveAttribute("href", /^\/remember\/memory-(revision|questions)$/);
    await expect(step("One memory exercise")).toHaveAttribute("href", /^\/remember\/memory\/(words|numbers|names|list)$/);
    await expect(step("One thinking drill")).toHaveAttribute("href", "/think/daily");
  });

  test("clicking the thinking drill step opens the daily mix", async ({ page }) => {
    await page.getByRole("listitem").filter({ hasText: "One thinking drill" }).getByRole("link").first().click();
    await expect(page).toHaveURL(/\/think\/daily$/);
    await expect(page.getByRole("heading", { name: "Daily Mix" })).toBeVisible();
  });

  test("another exercise can be picked for the current step", async ({ page }) => {
    await page.getByText("Pick a different one").click();
    const current = page.locator('[aria-current="step"]');
    await expect(current.locator("details").getByRole("link").first()).toBeVisible();
  });
});
