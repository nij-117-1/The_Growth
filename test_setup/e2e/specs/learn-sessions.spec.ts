import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/learn/sessions";
const NO_MATCH_QUERY = "zzz e2e no such title";

test.describe("/learn/sessions", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e186");
  });

  test("the page loads and shows its heading and the new-session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "My Sessions", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Saved sessions" })).toBeAttached();
    await expect(page.getByRole("heading", { name: "Start something new" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first run: shows the empty message or the saved list, never both", async ({ page }) => {
    await page.goto(ROUTE);
    const empty = page.getByText("Nothing saved yet.", { exact: false });
    const search = page.getByRole("searchbox", { name: "Search saved sessions by title" });
    await expect(empty.or(search)).toBeVisible();
    if (await empty.isVisible()) {
      await expect(search).toHaveCount(0);
      await expect(page.getByRole("group", { name: "Filter by feature" })).toHaveCount(0);
    } else {
      await expect(page.getByRole("group", { name: "Filter by feature" })).toBeVisible();
      await expect(page.getByRole("button", { name: /^All/ })).toHaveAttribute("aria-pressed", "true");
    }
  });

  test("starting something new lists every feature with its new-session link", async ({ page }) => {
    await page.goto(ROUTE);
    const newSection = page.locator("#sh-new");
    await expect(newSection).toBeVisible();
    await expect(newSection.getByRole("link", { name: /Skill Architect/ })).toHaveAttribute(
      "href",
      "/learn/skill-architect/new",
    );
    await expect(newSection.getByRole("link", { name: /How to Be 1%/ })).toHaveAttribute(
      "href",
      "/learn/how-to-be-1-percent",
    );
    await expect(newSection.getByRole("link", { name: /Course Builder/ })).toHaveAttribute("href", "/learn/course-builder");
    await expect(newSection.getByRole("link", { name: /Quick Explain/ })).toHaveAttribute(
      "href",
      "/chat/agents?agent=builtin-explain",
    );
  });

  test("search with no matching title shows the no-match message", async ({ page }) => {
    await page.goto(ROUTE);
    const search = page.getByRole("searchbox", { name: "Search saved sessions by title" });
    if ((await search.count()) === 0) {
      test.info().annotations.push({ type: "note", description: "No saved sessions for this account; search not shown." });
      return;
    }
    await search.fill(NO_MATCH_QUERY);
    await expect(page.getByText("No session title matches. Try a shorter word.")).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("0 sessions shown");
    await search.fill("");
    await expect(page.getByText("No session title matches.")).toHaveCount(0);
  });

  test("the Pick up card continues to the most recent saved session", async ({ page }) => {
    await page.goto(ROUTE);
    const resume = page.getByRole("region", { name: "Pick up where you left off" });
    if ((await resume.count()) === 0) {
      test.info().annotations.push({ type: "note", description: "No saved sessions for this account; Pick up card not shown." });
      return;
    }
    const href = await resume.getByRole("link", { name: "Continue" }).getAttribute("href");
    expect(href).toBeTruthy();
    // The first saved row is the most recent one, and the Continue link points at it.
    const firstRow = page.getByRole("region", { name: "Saved sessions" }).getByRole("list").getByRole("link").first();
    await expect(firstRow).toHaveAttribute("href", href!);
  });

  test("on a phone, filter chips wrap and the page does not scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(ROUTE);
    const group = page.getByRole("group", { name: "Filter by feature" });
    if ((await group.count()) === 0) {
      test.info().annotations.push({ type: "note", description: "No saved sessions for this account; filter chips not shown." });
      return;
    }
    const sizes = await group.evaluate((el) => ({ box: el.scrollWidth - el.clientWidth }));
    expect(sizes.box).toBeLessThanOrEqual(0);
    const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(pageOverflow).toBeLessThanOrEqual(0);
  });

  test("on a phone, the sticky Start something new button opens a sheet of features", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(ROUTE);
    const sheet = page.getByRole("dialog", { name: "Start something new" });
    // Retry the click until the sheet opens: the first click can land before React has hydrated.
    await page.waitForLoadState("networkidle").catch(() => {});
    await expect(async () => {
      await page.getByRole("button", { name: "Start something new" }).last().click();
      await expect(sheet).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 30000 });
    await expect(sheet.getByRole("link", { name: /Skill Architect/ })).toBeVisible();
    await expect(sheet.getByRole("link", { name: /Course Builder/ })).toBeVisible();
    await expect(sheet.getByRole("link", { name: /Conceptual Bridge/ })).toBeVisible();
  });
});
