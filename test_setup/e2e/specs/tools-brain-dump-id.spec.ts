import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /tools/brain-dump/[id] is redirected to /personal/notes in webui/next.config.ts
// ("Brain Dump was merged into Notes"), so the note editor is never shown at this address.
// These tests check that redirect for a real-looking id and for an unknown id.

const run = Date.now().toString(36);

test.describe("/tools/brain-dump/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e336");
  });

  test("a note address redirects to the Notes page and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/tools/brain-dump/e2e-note-${run}`);
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByRole("heading", { name: "Notes", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an unknown note id also lands on Notes, not on a Note not found screen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/tools/brain-dump/e2e-missing-${run}`);
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByText("Note not found")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Notes page after the redirect offers a capture box for a new note", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/tools/brain-dump/e2e-note-${run}`);
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByRole("textbox", { name: "Quick capture" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
