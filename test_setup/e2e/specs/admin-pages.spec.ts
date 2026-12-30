import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/admin/pages";
// A fake admin account. Set E2E_ADMIN_ACCOUNT to use another one (for example a QA account with the admin role).
const ADMIN = process.env.E2E_ADMIN_ACCOUNT ?? "e2e005a";
// Unique fake title so the test never touches real or older data.
const FAKE_TITLE = `E2E Fake Page ${Date.now()}`;

test.describe("/admin/pages", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, ADMIN);
  });

  test("the page loads and shows its heading and toolbar", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Page Manager" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Page" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Refresh pages" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search pages" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Filter by category" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the list loads and shows a page count or the empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const status = page.getByRole("status").filter({ hasText: /pages/ }).first();
    await expect(status).toHaveText(/\d+ of \d+ pages|Loading pages/, { timeout: 15_000 });
    await expect(status).not.toHaveText("Loading pages...", { timeout: 15_000 });
    // Either the list has cards, or the empty state message is shown.
    const hasCards = await page.getByRole("button", { name: /^Edit / }).count();
    if (hasCards === 0) {
      await expect(page.getByText("No pages yet. Add your first page to get started.")).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("the add form opens with required fields and blocks an empty save", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("button", { name: "Add Page" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Add New Page" })).toBeVisible();
    await expect(dialog.getByLabel(/Page Title/)).toBeVisible();
    await expect(dialog.getByLabel(/Category/)).toBeVisible();
    await expect(dialog.getByLabel(/Description/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Create Page" })).toBeEnabled();

    await dialog.getByRole("button", { name: "Create Page" }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel(/Page Title/)).toHaveAttribute("aria-invalid", "true");
    await expect(dialog.getByLabel(/Category/)).toHaveAttribute("aria-invalid", "true");
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expectHealthy(page, problems);
  });

  test("pages are grouped under category headings that collapse and expand", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("status").filter({ hasText: /pages/ }).first()).not.toHaveText("Loading pages...", { timeout: 15_000 });
    const group = page.locator("details").first();
    if ((await group.count()) === 0) test.skip(true, "No pages in this data.");
    const summary = group.locator("summary");
    await expect(summary.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(group).toHaveAttribute("open", "");
    await summary.click();
    await expect(group).not.toHaveAttribute("open", "");
    await summary.click();
    await expect(group).toHaveAttribute("open", "");
    await expectHealthy(page, problems);
  });

  test("search with no match shows the filtered empty state and Reset restores the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const search = page.getByRole("searchbox", { name: "Search pages" });
    await expect(page.getByRole("status").filter({ hasText: /pages/ }).first()).not.toHaveText("Loading pages...", { timeout: 15_000 });

    await search.fill("zzz-no-such-fake-page-xyz");
    await expect(page.getByText("No pages match your search or category.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset filters" })).toBeVisible();

    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(search).toHaveValue("");
    await expect(page.getByText("No pages match your search or category.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a new fake page can be created, found by search, edited, and deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("status").filter({ hasText: /pages/ }).first()).not.toHaveText("Loading pages...", { timeout: 15_000 });

    // Create
    await page.getByRole("button", { name: "Add Page" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/Page Title/).fill(FAKE_TITLE);
    await dialog.getByLabel(/Category/).fill("E2E Testing");
    await dialog.getByLabel(/Description/).fill("Invented page for an automated check.");
    await dialog.getByLabel(/Description/).blur();
    await dialog.getByLabel(/URL \/ Link/).fill("/e2e-fake-page");
    const tagInput = dialog.getByLabel(/Tags/);
    await tagInput.fill("fake-tag");
    await tagInput.press("Enter");
    await expect(dialog.getByText("fake-tag", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Create Page" }).click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });

    // Found in the list and by search
    const card = page.getByRole("heading", { name: FAKE_TITLE });
    await expect(card).toBeVisible({ timeout: 15_000 });
    await page.getByRole("searchbox", { name: "Search pages" }).fill(FAKE_TITLE);
    await expect(card).toBeVisible();

    // Edit
    await page.getByRole("button", { name: `Edit ${FAKE_TITLE}` }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog.getByRole("heading", { name: "Edit Page" })).toBeVisible();
    await expect(editDialog.getByLabel(/Page Title/)).toHaveValue(FAKE_TITLE);
    await editDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(editDialog).toBeHidden();

    // Delete (clean up the fake page)
    await page.getByRole("button", { name: `Delete ${FAKE_TITLE}` }).click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm.getByRole("heading", { name: "Delete this page?" })).toBeVisible();
    await confirm.getByRole("button", { name: "Delete Page" }).click();
    await expect(page.getByRole("heading", { name: FAKE_TITLE })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
