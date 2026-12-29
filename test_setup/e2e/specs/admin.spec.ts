import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/admin", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e003a");
  });

  test("/admin redirects to User Management and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/users/);
    await expect(page.getByRole("heading", { name: "User Management" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("users page lists the signed-in admin, marked (you), and filters by status", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "User Management" })).toBeVisible();
    const self = page.getByRole("listitem").filter({ hasText: "e2e003a" });
    await expect(self).toBeVisible();
    await expect(self.getByText("(you)")).toBeVisible();

    const statusFilter = page.getByRole("group", { name: "Filter by status" });
    await expect(statusFilter.getByRole("button", { name: /^All \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");
    await statusFilter.getByRole("button", { name: /^Active \(\d+\)$/ }).click();
    await expect(statusFilter.getByRole("button", { name: /^Active \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");
    await expectHealthy(page, problems);
  });

  test("user search shows an empty result and can be cleared", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/users");
    const search = page.getByRole("searchbox", { name: "Search users" });
    await search.fill("no-such-person-xyz");
    await expect(page.getByText("No users match.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filter" }).click();
    await expect(search).toHaveValue("");
    await expect(page.getByRole("listitem").filter({ hasText: "e2e003a" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("page manager loads with its Add Page control and search", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/pages");
    await expect(page.getByRole("heading", { name: "Page Manager" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Page" })).toBeEnabled();
    await expect(page.getByRole("searchbox", { name: "Search pages" })).toBeVisible();
    await expect(page.locator("p[role=status]")).toHaveText(/pages$/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("system settings shows the announcement editor with Publish disabled until text is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "System Settings" })).toBeVisible();
    const message = page.getByLabel("Message");
    await expect(message).toBeVisible();
    const publish = page.getByRole("button", { name: "Publish" });
    await expect(publish).toBeDisabled();
    await message.fill("Fake maintenance notice for testing.");
    await expect(publish).toBeEnabled();
    await expect(page.getByText("Preview")).toBeVisible();
    // Not published: that would change the announcement shown to every user.
    await expectHealthy(page, problems);
  });

  test("system settings shows the shared AI key form with Save, without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await expect(page.getByText("Shared AI key")).toBeVisible();
    await expect(page.getByLabel("Model name")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "API key" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeVisible();
    // Not saved or tested: no real key is used and no model is called.
    await expectHealthy(page, problems);
  });

  test("billing shows the not-set-up state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/billing");
    await expect(page.getByRole("heading", { name: "Billing & Subscription" })).toBeVisible();
    await expect(page.getByText("Billing is not set up yet.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
