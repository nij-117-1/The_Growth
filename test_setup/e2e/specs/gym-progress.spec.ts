import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/gym/progress", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e104");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/progress");
    await expect(page.getByRole("heading", { name: "My progress", level: 1 })).toBeVisible();
    await expect(page.getByText("These are practice counts, not a score of you.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a new account shows the first-run empty state", async ({ page }) => {
    await page.goto("/gym/progress");
    await expect(page.getByText("Nothing to compare yet", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open the Daily Mix" })).toHaveAttribute("href", "/think/daily");
    await expect(page.getByRole("button", { name: "Delete progress history" })).toHaveCount(0);
  });

  test("the Daily Mix link in the empty state opens the drill", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/progress");
    await page.getByRole("link", { name: "Open the Daily Mix" }).click();
    await expect(page).toHaveURL(/\/think\/daily/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
