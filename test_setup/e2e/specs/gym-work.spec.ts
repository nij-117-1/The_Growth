import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. This page lists saved Mind Gym attempts; it has no AI calls.
// The data for this account is not known in advance, so tests accept either the first-run
// empty state or a populated list, and check the parts that exist in each case.

test.describe("/gym/work", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e105");
  });

  test("the page loads and shows its heading and intro", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    await expect(page.getByRole("heading", { name: "My work", level: 1 })).toBeVisible();
    await expect(page.getByText("Everything you saved, and how it has changed.")).toBeVisible();
    await expect(page.getByRole("link", { name: "See your check-ins" })).toHaveAttribute("href", "/personal/feel/check-in");
    await expectHealthy(page, problems);
  });

  test("shows either the first-run empty state or the saved work with its progress", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    const empty = page.getByRole("heading", { name: "Nothing saved yet" });
    const populated = page.getByRole("heading", { name: "Progress", level: 2 });
    await expect(empty.or(populated)).toBeVisible();

    if (await empty.isVisible()) {
      await expect(page.getByText(/Finish one exercise and it appears here/)).toBeVisible();
      await expect(page.getByRole("link", { name: "Try today’s exercise" })).toHaveAttribute("href", "/gym");
    } else {
      await expect(page.getByText(/You practised on \d+ days? this week\./)).toBeVisible();
      await expect(page.getByRole("heading", { name: "Saved attempts", level: 2 })).toBeVisible();
      await expect(page.getByRole("button", { name: /^Download all \(\d+\)$/ })).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });

  test("the area filter shows each area and marks the chosen one as pressed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    const filter = page.getByRole("group", { name: "Filter by area" });
    if (await page.getByRole("heading", { name: "Nothing saved yet" }).isVisible()) {
      test.info().annotations.push({ type: "note", description: "empty account: filter group is not shown" });
      await expectHealthy(page, problems);
      return;
    }
    for (const label of ["All", "Create", "Studio", "Think", "Feel"]) {
      await expect(filter.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await expect(filter.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "true");

    await filter.getByRole("button", { name: "Feel", exact: true }).click();
    await expect(filter.getByRole("button", { name: "Feel", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(filter.getByRole("button", { name: "All", exact: true })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: /^Download Feel \(\d+\)$/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("download saves a Markdown file of the visible work", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    if (await page.getByRole("heading", { name: "Nothing saved yet" }).isVisible()) {
      test.info().annotations.push({ type: "note", description: "empty account: nothing to download" });
      await expectHealthy(page, problems);
      return;
    }
    const download = page.getByRole("button", { name: /^Download all \(\d+\)$/ });
    await expect(download).toBeEnabled();
    const [file] = await Promise.all([page.waitForEvent("download"), download.click()]);
    expect(file.suggestedFilename()).toMatch(/^mind-gym-work-\d{4}-\d{2}-\d{2}\.md$/);
    await expectHealthy(page, problems);
  });

  test("a saved attempt expands to show the task and the attempt", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    if (await page.getByRole("heading", { name: "Nothing saved yet" }).isVisible()) {
      test.info().annotations.push({ type: "note", description: "empty account: no attempt to open" });
      await expectHealthy(page, problems);
      return;
    }
    const first = page.locator("ul > li details").first();
    await first.locator("summary").click();
    await expect(first.getByRole("heading", { name: "Task", level: 3 })).toBeVisible();
    await expect(first.getByRole("heading", { name: "Your attempt", level: 3 })).toBeVisible();
    await expect(first.getByRole("button", { name: "Delete" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("delete everything stays disabled until DELETE is typed, and can be cancelled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/gym/work");
    if (await page.getByRole("heading", { name: "Nothing saved yet" }).isVisible()) {
      test.info().annotations.push({ type: "note", description: "empty account: delete-all is not shown" });
      await expectHealthy(page, problems);
      return;
    }
    await page.getByRole("button", { name: "Delete all my work…" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("heading", { name: /Delete all \d+ saved attempts\?/ })).toBeVisible();
    const confirm = dialog.getByRole("button", { name: "Delete everything" });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel("Type DELETE to confirm").fill("DELET");
    await expect(confirm).toBeDisabled();
    await dialog.getByRole("button", { name: "Keep my work" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { name: "My work", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
