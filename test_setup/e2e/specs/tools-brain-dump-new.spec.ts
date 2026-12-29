import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. A per-run marker keeps this run's notes apart from earlier runs.
const RUN = Date.now().toString(36);

test.describe("/tools/brain-dump/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e337");
  });

  test("the old address redirects to Notes (next.config.ts: Brain Dump merged into Notes)", async ({ page }) => {
    await page.goto("/tools/brain-dump/new");
    await expect(page).toHaveURL(/\/personal\/notes$/);
    await expect(page.getByRole("heading", { name: "Notes", exact: false }).first()).toBeVisible();
  });

  test("the page loads and shows its heading, back link and capture box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump/new");
    await expect(page.getByRole("heading", { name: "New note" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Notes" })).toHaveAttribute("href", "/tools/brain-dump");
    await expect(page.getByLabel("What's on your mind?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save note" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("saving an empty box shows a plain message and keeps the page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump/new");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByRole("alert")).toHaveText("Type something first. Anything counts.");
    await expect(page).toHaveURL(/\/tools\/brain-dump\/new$/);
    await expectHealthy(page, problems);
  });

  test("a typed note is saved and appears in the notes list", async ({ page }) => {
    const problems = watchPage(page);
    const marker = `Dentist booking ${RUN}`;
    await page.goto("/tools/brain-dump/new");
    await page.getByLabel("What's on your mind?").fill(`${marker} #e2e-errands`);
    await page.getByRole("button", { name: "Save note" }).click();
    // Saving returns to the list.
    await expect(page).toHaveURL(/\/tools\/brain-dump$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Brain Dump & Notes" })).toBeVisible();
    await expect(page.getByRole("link", { name: `Open note ${marker}` })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("unsaved text is kept in the box after a reload", async ({ page }) => {
    const problems = watchPage(page);
    const draft = `Draft idea ${RUN}`;
    await page.goto("/tools/brain-dump/new");
    await page.getByLabel("What's on your mind?").fill(draft);
    await page.reload();
    await expect(page.getByLabel("What's on your mind?")).toHaveValue(draft);
    await expectHealthy(page, problems);
  });

  test("the Notes back link returns to the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/tools/brain-dump/new");
    await page.getByRole("link", { name: "Notes" }).click();
    await expect(page).toHaveURL(/\/tools\/brain-dump$/);
    await expect(page.getByRole("heading", { name: "Brain Dump & Notes" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
