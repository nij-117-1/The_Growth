import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const LIST = "/learn/roadmap";
// Fake names only. Each test makes its own roadmap through the create dialog with manual points,
// so no AI model is called. The dialog's "Generate Main Points" button is never clicked.
const SUBJECT = "E2E Sample Roadmap Subject";
const POINT_ONE = "E2E Sample Point One";
const POINT_TWO = "E2E Sample Point Two";

/** Makes sure this account has an active master subject, adding a fake one on the Learn page if needed. */
async function ensureActiveSubject(page: Page): Promise<void> {
  const create = page.getByRole("button", { name: "Create Roadmap" });
  const needsSubject = page.getByText("Choose a master subject", { exact: false });
  await page.goto(LIST);
  // Wait for the page to finish loading the master subject before deciding, so the button is not read too early.
  await page.waitForLoadState("networkidle");
  if (!(await needsSubject.isVisible())) {
    await expect(create).toBeVisible({ timeout: 20_000 });
    return;
  }

  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: "E2E Sample Subject" });
  if ((await card.count()) === 0) {
    await page.locator("#main-content").getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await page.getByLabel("Name").fill("E2E Sample Subject Roadmap");
    await page.getByRole("dialog", { name: "Add master subject" }).getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add" }).click();
    card = page.getByRole("listitem").filter({ hasText: "E2E Sample Subject Roadmap" });
    await expect(card.getByRole("heading", { name: "E2E Sample Subject Roadmap" })).toBeVisible();
  }
  await card.getByRole("button", { name: /Select and continue|Open dashboard/ }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  await page.goto(LIST);
  await expect(create).toBeVisible({ timeout: 20_000 });
}

/** Creates a fake roadmap with manual main points (no AI) and returns once the detail page is shown. */
async function createRoadmap(page: Page, points: string[]): Promise<void> {
  await page.goto(LIST);
  await page.getByRole("button", { name: "Create Roadmap" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Subject", { exact: true }).fill(SUBJECT);
  for (const point of points) {
    await dialog.getByRole("textbox", { name: "Add a main point manually…" }).fill(point);
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
  }
  await dialog.getByRole("button", { name: "Create Roadmap", exact: true }).click();
  await expect(page).toHaveURL(/\/learn\/roadmap\/[^/]+$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: SUBJECT, level: 1 })).toBeVisible();
}

/** Deletes one main point through its confirm dialog. */
async function deletePoint(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "Delete main point" }).first().click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByText(`Delete “${title}”?`)).toBeVisible();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
}

test.describe("/learn/roadmap/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e183");
    await ensureActiveSubject(page);
  });

  test("the page loads with its heading, level badges, view switch and the Up next card", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE, POINT_TWO]);
    const problems = watchPage(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: SUBJECT, level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "All roadmaps" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Roadmap view" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy as Markdown" }).first()).toBeEnabled();
    const upNext = page.locator("[aria-live=polite]").filter({ hasText: POINT_ONE });
    await expect(upNext).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark done" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Go to it" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("list view: lists points, a point expands to show its subpoint controls, and a manual point can be added", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE]);
    await page.getByRole("button", { name: "Expand main point" }).click();
    await expect(page.getByRole("button", { name: "Collapse main point" })).toBeVisible();
    // Generate subpoints calls an AI model, so it is only checked for being present.
    await expect(page.getByRole("button", { name: /Generate subpoints/ })).toBeEnabled();
    await expect(page.getByRole("textbox", { name: "Add a subpoint manually…" }).first()).toBeVisible();

    await page.getByRole("textbox", { name: "Add a main point manually…" }).first().fill(POINT_TWO);
    await page.getByRole("button", { name: "Add main point" }).click();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_TWO}" done` })).toBeVisible();
  });

  test("ticking a point moves the Up next card to the next open point", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE, POINT_TWO]);
    await page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` }).click();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` })).toBeChecked();
    await expect(page.locator("[aria-live=polite]").filter({ hasText: POINT_TWO })).toBeVisible();
    await page.getByRole("button", { name: "Go to it" }).click();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_TWO}" done` })).toBeFocused();
  });

  test("Mark done on the Up next card ticks that point and moves on", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE, POINT_TWO]);
    await page.getByRole("button", { name: "Mark done" }).click();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` })).toBeChecked();
    await expect(page.locator("[aria-live=polite]").filter({ hasText: POINT_TWO })).toBeVisible();
    await page.getByRole("button", { name: "Mark done" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Everything here is done" })).toBeVisible();
  });

  test("mind map switch shows the map and can return to the list", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE]);
    const mapButton = page.getByRole("button", { name: "Mind map", exact: true });
    await mapButton.click();
    await expect(mapButton).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel(`Mind map of ${SUBJECT}`).first()).toBeVisible();
    // Generating subpoints from a map node calls an AI model, so it is not clicked.

    await page.getByRole("button", { name: "List", exact: true }).click();
    await expect(page.getByRole("button", { name: "List", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` })).toBeVisible();
  });

  test("deleting a point shows an undo notice, and Undo puts it back", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE, POINT_TWO]);
    await deletePoint(page, POINT_ONE);
    await expect(page.getByRole("status").filter({ hasText: `Removed “${POINT_ONE}”.` }).first()).toBeVisible();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` })).toHaveCount(0);

    await page.getByRole("button", { name: "Undo", exact: true }).first().click();
    await expect(page.getByRole("checkbox", { name: `Mark "${POINT_ONE}" done` })).toBeVisible();
  });

  test("first run: removing the last point shows the empty state", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE]);
    await deletePoint(page, POINT_ONE);
    await expect(page.getByText("No main points yet")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Add a main point manually…" }).first()).toBeVisible();
  });

  test("deleting the roadmap asks first, then returns to the roadmap list without it", async ({ page }) => {
    await createRoadmap(page, [POINT_ONE]);
    await page.getByRole("button", { name: "Delete roadmap" }).first().click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("heading", { name: "Delete this roadmap?" })).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL(/\/learn\/roadmap$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Learning Roadmap", level: 1 })).toBeVisible();
  });
});
