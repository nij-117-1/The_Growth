import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/", () => {
  test.describe("signed in", () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page, "e2e001");
    });

    test("the root address sends the user to the dashboard and shows its heading", async ({ page }) => {
      const problems = watchPage(page);
      await page.goto("/");
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expectHealthy(page, problems);
    });

    test("the dashboard shows the Overview and By skill mode switch, with Overview selected", async ({ page }) => {
      const problems = watchPage(page);
      await page.goto("/");
      const switcher = page.getByRole("navigation", { name: "Dashboard view" });
      await expect(switcher.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
      await expect(switcher.getByRole("link", { name: "By skill" })).toBeVisible();
      await expectHealthy(page, problems);
    });

    test("choosing By skill opens the skill view and remembers the choice", async ({ page }) => {
      const problems = watchPage(page);
      await page.goto("/");
      const switcher = page.getByRole("navigation", { name: "Dashboard view" });
      await switcher.getByRole("link", { name: "By skill" }).click();
      await expect(page).toHaveURL(/\/dashboard\?view=skill/);
      await expect(switcher.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expectHealthy(page, problems);

      // The choice is stored in a cookie, so returning to the root address keeps the skill view.
      await page.goto("/");
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(switcher.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");
    });

    test("switching back to Overview shows the Overview mode again", async ({ page }) => {
      const problems = watchPage(page);
      await page.goto("/dashboard?view=skill");
      const switcher = page.getByRole("navigation", { name: "Dashboard view" });
      await switcher.getByRole("link", { name: "Overview" }).click();
      await expect(page).toHaveURL(/\/dashboard\?view=overview/);
      await expect(switcher.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
      await expectHealthy(page, problems);
    });
  });

  test.describe("signed out", () => {
    test("a visitor with no session is sent to sign in", async ({ page }) => {
      const problems = watchPage(page);
      await page.goto("/");
      await expect(page).toHaveURL(/\/login/, { timeout: 20_000 });
      await expectHealthy(page, problems);
    });
  });
});
