import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const GOAL = "Swim 25 m unaided";
const FIELD = "Swimming";
// Unique per run, so an invitation left over from an earlier run cannot match this one.
const COACH = `fake-coach-${Date.now().toString(36)}`;

/** Opens the invite form when it is folded away (once the account already has a coach). */
async function openInvite(page: Page): Promise<void> {
  const toggle = page.locator("summary", { hasText: "Invite another coach" });
  if ((await toggle.count()) > 0 && !(await page.getByLabel("Your coach’s username").isVisible())) await toggle.click();
  await expect(page.getByLabel("Your coach’s username")).toBeVisible();
}

/** Makes a path with the starter template (no AI) if this fake account has none yet. */
async function ensurePath(page: Page): Promise<void> {
  await page.goto("/path/coach");
  await expect(page.getByRole("heading", { name: "People you coach" })).toBeVisible();
  if ((await page.getByRole("link", { name: "Make your path" }).count()) === 0) return;
  await page.goto("/path/map/new");
  await page.getByLabel("Your goal").fill(GOAL);
  await page.getByLabel("Your field").fill(FIELD);
  await page.getByRole("button", { name: "Use a starter template (no AI)" }).click();
  await expect(page).toHaveURL(/\/path\/map(\?.*)?$/, { timeout: 30_000 });
}

test.describe("/path/coach", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e233");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/path/coach");
    await expect(page.getByRole("heading", { name: "Coach circle", level: 1 })).toBeVisible();
    await expect(page.getByText("Let someone you trust follow one of your paths.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with no path, asks the learner to make one and links to the path map", async ({ page }) => {
    await page.goto("/path/coach");
    await expect(page.getByRole("heading", { name: "People you coach" })).toBeVisible();
    // This account starts with no path. If an earlier run already made one, the invite form shows instead.
    if ((await page.getByLabel("Your coach’s username").count()) > 0 || (await page.locator("summary", { hasText: "Invite another coach" }).count()) > 0) {
      await expect(page.getByRole("link", { name: "Make your path" })).toHaveCount(0);
      return;
    }
    await expect(page.getByText("First make a path, then invite a coach to follow it.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Make your path" })).toHaveAttribute("href", "/path/map");
    await expect(page.getByText("No invitations. To be someone’s coach, give them your username.")).toBeVisible();
  });

  test("once a path exists, shows the invite form and the progress report", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    await page.goto("/path/coach");
    await openInvite(page);
    await expect(page.getByText("First make a path, then invite a coach to follow it.")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Coach not in this app?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Download a progress report" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the invite form offers the path, the username, the score option and the consent box", async ({ page }) => {
    await ensurePath(page);
    await page.goto("/path/coach");
    await openInvite(page);
    await expect(page.getByLabel("Which path?")).toContainText(GOAL);
    await expect(page.getByLabel("Your coach’s username")).toBeEditable();
    await expect(page.getByLabel("Also share my results from the Scoreboard (optional)")).not.toBeChecked();
    await expect(page.getByLabel("I understand, and I know this person.")).not.toBeChecked();
    await expect(page.getByRole("button", { name: "Invite coach" })).toBeEnabled();
  });

  test("inviting a coach shows the invitation under My coaches, and it can be cancelled and removed", async ({ page }) => {
    const problems = watchPage(page);
    await ensurePath(page);
    await page.goto("/path/coach");
    await openInvite(page);
    await page.getByLabel("Your coach’s username").fill(COACH);
    await page.getByLabel("I understand, and I know this person.").check();
    await page.getByRole("button", { name: "Invite coach" }).click();

    await expect(page.getByRole("status").filter({ hasText: "Invitation saved." })).toContainText(COACH);
    await expect(page.getByRole("heading", { name: "My coaches" })).toBeVisible();
    const card = page.getByRole("listitem").filter({ hasText: COACH });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(GOAL);
    await expect(card).toContainText("Waiting for them to accept");
    await expect(page.getByLabel("Your coach’s username")).toHaveValue("");

    // Each end step takes two taps: the first arms the button, the second confirms.
    await card.getByRole("button", { name: "Cancel invitation" }).click();
    await card.getByRole("button", { name: `Yes, end coaching with ${COACH}` }).click();
    await expect(card).toContainText("Ended. They can see nothing.");

    await card.getByRole("button", { name: "Remove from list" }).click();
    await card.getByRole("button", { name: `Remove ${COACH} and their 0 comments?` }).click();
    await expect(card).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the progress report downloads as a Markdown file with the path goal", async ({ page }) => {
    await ensurePath(page);
    await page.goto("/path/coach");
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download a progress report" }).click();
    const download = await downloaded;
    expect(download.suggestedFilename()).toBe("progress-report.md");
    const fs = await import("node:fs/promises");
    const body = await fs.readFile(await download.path(), "utf8");
    expect(body).toContain(GOAL);
    await expect(page.getByText("Downloaded progress-report.md. Read it before you send it.")).toBeVisible();
  });
});
