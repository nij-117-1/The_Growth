import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// A fake admin account. Set E2E_ADMIN_ACCOUNT to use another one (for example a QA account with the admin role).
const ADMIN = process.env.E2E_ADMIN_ACCOUNT ?? "e2e007a";

test.describe("/admin/users", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, ADMIN);
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "User Management" }).first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Filter by status" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the status filters open and narrow the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const filters = page.getByRole("group", { name: "Filter by status" });
    await expect(filters.getByRole("button", { name: /^All \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");

    await filters.getByRole("button", { name: /^Needs approval \(\d+\)$/ }).click();
    await expect(filters.getByRole("button", { name: /^Needs approval/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Needs approval", { exact: true }).first()
      .or(page.getByText("No users match.")).first()).toBeVisible();

    await filters.getByRole("button", { name: /^Active \(\d+\)$/ }).click();
    await expect(filters.getByRole("button", { name: /^Active/ })).toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("search by name finds the signed-in admin, and a miss shows the empty message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const search = page.getByRole("searchbox", { name: "Search users" });

    await search.fill(ADMIN);
    await expect(page.getByText("(you)")).toBeVisible();
    await expect(page.getByRole("button", { name: `Actions for ${ADMIN}`, exact: true })).toBeVisible();

    await search.fill("no-such-fake-user-zz");
    await expect(page.getByText("No users match.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("your own row has no reset or deactivate actions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    await page.getByRole("searchbox", { name: "Search users" }).fill(ADMIN);
    await page.getByRole("button", { name: `Actions for ${ADMIN}`, exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Edit roles" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Reset password" })).toHaveCount(0);
    await expect(page.getByRole("menuitem", { name: "Deactivate" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("Create user opens the form with its fields, and Cancel closes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    await page.getByRole("button", { name: "Create user" }).click();
    const dialog = page.getByRole("dialog", { name: "Create user" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Username")).toBeVisible();
    await expect(dialog.getByLabel("Email")).toBeVisible();
    await expect(dialog.getByLabel("Temporary password")).toBeVisible();
    await expect(dialog.getByText("Make this person an admin")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("waiting accounts get a banner that opens the Needs approval filter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const banner = page.getByRole("status").filter({ hasText: /waiting for approval/ });
    if ((await banner.count()) === 0) test.skip(true, "No accounts are waiting for approval in this data.");
    await banner.getByRole("button", { name: "Review waiting accounts" }).click();
    await expect(page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: /^Needs approval/ }))
      .toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("the list shows 25 at a time and Show more reveals the next 25", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const more = page.getByRole("button", { name: /^Show \d+ more \(\d+ not shown\)$/ });
    if ((await more.count()) === 0) test.skip(true, "Fewer than 26 users in this data.");
    await expect(page.getByText(/^Showing 25 of \d+$/)).toBeVisible();
    await more.click();
    await expect(page.getByText(/^Showing 50 of \d+$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the audit activity section expands", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const summary = page.getByText("Recent security and admin activity");
    await summary.click();
    await expect(page.getByText("Nothing recorded yet.").or(page.locator("time").first())).toBeVisible();
    await expectHealthy(page, problems);
  });
});
