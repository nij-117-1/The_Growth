import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const SUBJECT = `E2E Sample Subject ${Date.now()}`;

// The navbar also has an "Add subject" button, so scope page-level buttons to the main content.
const main = (page: Page) => page.locator("#main-content");

test.describe("/learn", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e164");
  });

  test("the page loads and shows its heading and subject picker", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Choose a master subject" })).toBeVisible();
    await expect(main(page).getByRole("button", { name: "Add subject" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a page opened earlier is offered under Pick up where you left off", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/key-points");
    await expect(page.getByRole("heading", { name: "Key Points", level: 1 })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("nav.recent-routes.v1") ?? ""))
      .toContain("/learn/key-points");
    await page.goto("/learn");
    const recent = page.getByRole("navigation", { name: "Recently opened pages" });
    await expect(page.getByRole("heading", { name: "Pick up where you left off" })).toBeVisible();
    await expect(recent.getByRole("link", { name: /Key Points/ })).toHaveAttribute("href", "/learn/key-points");
    await expectHealthy(page, problems);
  });

  test("the next-step links go to the tools and sessions pages", async ({ page }) => {
    await page.goto("/learn");
    const nav = page.getByRole("navigation", { name: "Next step" });
    await expect(nav.getByRole("link", { name: "Find a learning tool" })).toHaveAttribute("href", "/learn/tools");
    await expect(nav.getByRole("link", { name: "Continue a saved session" })).toHaveAttribute("href", "/learn/sessions");
  });

  test("adding a subject shows it in the list with its kind", async ({ page }) => {
    await page.goto("/learn");
    await main(page).getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();

    await page.getByLabel("Name").fill(SUBJECT);
    await page.getByRole("dialog").getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Skip and add" }).click();

    const card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible({ timeout: 30_000 });
    await expect(card.getByText("Knowledge", { exact: true })).toBeVisible({ timeout: 30_000 });
  });

  test("selecting a subject moves to the dashboard", async ({ page }) => {
    await page.goto("/learn");
    const card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card).toBeVisible({ timeout: 30_000 });
    await card.getByRole("button", { name: /Select and continue|Open dashboard/ }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  });

  test("removing a subject asks first, and Remove deletes it", async ({ page }) => {
    await page.goto("/learn");
    const card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card).toBeVisible({ timeout: 30_000 });

    await card.getByRole("button", { name: `Remove ${SUBJECT}` }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText(`Remove \u201c${SUBJECT}\u201d?`)).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: `Remove ${SUBJECT}` }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Master subject removed.")).toBeVisible();
    await expect(page.getByRole("heading", { name: SUBJECT })).toHaveCount(0);
  });
});
