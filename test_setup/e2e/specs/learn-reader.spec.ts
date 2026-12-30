import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake names only. Documents are listed under the active master subject, so the setup selects a fake subject.
const SUBJECT = "E2E Sample Subject Reader";
const TITLE = "E2E Sample Paper Reader";
const RENAMED = "E2E Sample Paper Reader renamed";
const NO_MATCH = "Nothing matches. Clear the search or the Starred filter.";

// A tiny fake PDF with no real content. The server only checks the %PDF- header.
const FAKE_PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");

/**
 * The Margin library only lists documents under an active master subject. Adds the fake subject on
 * the Learn page if needed and selects it. Does not call any model.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: SUBJECT });
  if ((await card.count()) === 0) {
    await page.locator("#main-content").getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await page.getByLabel("Name").fill(SUBJECT);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible();
  }
  // Already the active subject: the scope is read on the server, so no click is needed.
  if ((await card.getByRole("button", { name: "Open dashboard" }).count()) > 0) return;
  await card.getByRole("button", { name: "Select and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe("/learn/reader", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e179");
    await ensureActiveSubject(page);
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    await expect(page.getByRole("heading", { name: "Margin", level: 1 })).toBeVisible();
    await expect(page.getByText("Read, mark up, and pick up where you left off.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the first-run empty state or the library", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    const empty = page.getByRole("heading", { name: "Your library is empty" });
    const library = page.getByRole("searchbox", { name: "Search your library" });
    await expect(empty.or(library)).toBeVisible();
    if (await empty.isVisible()) {
      await expect(page.getByText("Add a paper, book or course PDF.", { exact: false })).toBeVisible();
      await expect(page.getByRole("button", { name: "Add PDF" }).first()).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });

  test("adding a fake PDF lists it in the library", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    await expect(page.getByRole("heading", { name: "Margin", level: 1 })).toBeVisible();
    if ((await page.getByRole("link", { name: TITLE, exact: true }).count()) === 0) {
      await page.locator('input[type="file"]').setInputFiles({
        name: `${TITLE}.pdf`,
        mimeType: "application/pdf",
        buffer: FAKE_PDF,
      });
      // A single upload opens the document in the reader.
      await expect(page).toHaveURL(/\/learn\/reader\/[^/]+$/, { timeout: 30_000 });
      await page.goto("/learn/reader");
    }
    await expect(page.getByRole("link", { name: TITLE, exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("search narrows the library and an unmatched search shows a message", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    const card = page.getByRole("link", { name: TITLE, exact: true });
    await expect(card).toBeVisible();
    const search = page.getByRole("searchbox", { name: "Search your library" });
    await search.fill("reader");
    await expect(card).toBeVisible();
    await search.fill("no such fake title");
    await expect(page.getByText(NO_MATCH)).toBeVisible();
    await expect(card).toHaveCount(0);
    await search.fill("");
    await expect(card).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("starring a document and the Starred filter", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    const card = page.getByRole("link", { name: TITLE, exact: true });
    await expect(card).toBeVisible();
    const star = page.getByRole("button", { name: `Star ${TITLE}` });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });
    const starredFilter = page.getByRole("button", { name: "Starred" });
    await starredFilter.click();
    await expect(starredFilter).toHaveAttribute("aria-pressed", "true");
    await expect(card).toBeVisible();
    // Turn the filter off first: an unstarred card would otherwise leave the filtered list.
    await starredFilter.click();
    await expect(starredFilter).toHaveAttribute("aria-pressed", "false");
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "false", { timeout: 15_000 });
    await starredFilter.click();
    await expect(page.getByText(NO_MATCH)).toBeVisible();
    await starredFilter.click();
    await expect(card).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("renaming and deleting a fake document", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/reader");
    await expect(page.getByRole("link", { name: TITLE, exact: true })).toBeVisible();

    // Rename, then check the new title appears.
    await page.getByRole("button", { name: `More actions for ${TITLE}` }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    const dialog = page.getByRole("dialog", { name: "Rename" });
    await dialog.getByLabel("Title").fill(RENAMED);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("link", { name: RENAMED, exact: true })).toBeVisible({ timeout: 15_000 });

    // Cancelling the delete must keep the document.
    await page.getByRole("button", { name: `More actions for ${RENAMED}` }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm.getByText(`Delete “${RENAMED}”?`)).toBeVisible();
    await confirm.getByRole("button", { name: "Keep it" }).click();
    await expect(page.getByRole("link", { name: RENAMED, exact: true })).toBeVisible();

    // Delete it for real, so the next run starts from the same fake state.
    await page.getByRole("button", { name: `More actions for ${RENAMED}` }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("link", { name: RENAMED, exact: true })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
