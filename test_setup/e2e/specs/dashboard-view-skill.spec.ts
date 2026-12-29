import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** A fake skill this spec creates and deletes again, so the account ends with no skills, as it started. */
const SKILL = "E2E Sample Skill Eighty Seven";

/** True when this fake account already has a skill, so the By skill board is shown. */
async function hasSkill(page: Page): Promise<boolean> {
  // Wait for either the board or the empty state, so the check does not run before the page has rendered.
  const board = page.getByRole("combobox", { name: "Switch skill" });
  const empty = page.getByRole("heading", { name: "Choose a skill" });
  await expect(board.or(empty)).toBeVisible({ timeout: 20_000 });
  return (await board.count()) > 0;
}

/** The Apps section of the By skill board (its heading is "Apps (n)"). */
const appsRegion = (page: Page) => page.getByRole("region", { name: /^Apps/ });

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test.describe.serial("/dashboard?view=skill", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e087");
  });

  test("the By skill mode loads and is marked as the current view", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading").first()).toBeVisible();
    const toggle = page.getByRole("navigation", { name: "Dashboard view" });
    await expect(toggle.getByRole("link", { name: "By skill" })).toHaveAttribute("aria-current", "page");
    await expect(toggle.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);
  });

  test("first-run state: no skill shows the choose prompt and the New skill button", async ({ page }) => {
    await page.goto("/dashboard?view=skill");
    test.skip(await hasSkill(page), "account already has a skill; the empty state only shows with none");
    await expect(page.getByRole("heading", { name: "Choose a skill" })).toBeVisible();
    await expect(page.getByText("Create your first skill, for example Spanish or Thai boxing.")).toBeVisible();
    await expect(page.getByRole("button", { name: "New skill" })).toBeEnabled();
  });

  test("creating a skill from the empty state opens its board", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    if (await hasSkill(page)) test.skip(true, "a skill already exists on this account");
    await page.getByRole("button", { name: "New skill" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await dialog.getByLabel("Name", { exact: true }).fill(SKILL);
    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("heading", { name: SKILL, level: 1 })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Switch skill" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("with a skill: the header, the Add menu and the Apps list are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    test.skip(!(await hasSkill(page)), "no skill on this account yet");
    await expect(page.getByRole("heading", { name: SKILL, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Apps/ })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search pages by title or description" })).toBeEnabled();

    await appsRegion(page).getByRole("button", { name: /^Add/ }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem", { name: "App", exact: true })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Agent", exact: true })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Starter pack", exact: true })).toBeVisible();
    // Only checked as visible and enabled: the app manager is an AI assistant, so it is not opened.
    await expect(menu.getByRole("menuitem", { name: "Ask app manager" })).toBeEnabled();
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("adding an app through the picker puts it on the board, and removing it leaves the board as it was", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    test.skip(!(await hasSkill(page)), "no skill on this account yet");

    await appsRegion(page).getByRole("button", { name: /^Add/ }).click();
    await page.getByRole("menuitem", { name: "App", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: `Add to ${SKILL}` })).toBeVisible();

    // Pick the first app not yet on the board. Its title comes from its own Add button.
    const addButton = dialog.getByRole("list").getByRole("button", { name: /^Add / }).first();
    await expect(addButton).toBeVisible();
    const title = ((await addButton.getAttribute("aria-label")) ?? "").replace(/^Add /, "");
    expect(title.length, "the picker lists at least one app").toBeGreaterThan(0);
    await addButton.click();
    // An added app leaves the picker's list, so its Add button is gone.
    await expect(dialog.getByRole("button", { name: `Add ${title}`, exact: true })).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    const removeOnBoard = page.getByRole("button", { name: new RegExp(`^Remove ${escapeRe(title)} from `) });
    await expect(removeOnBoard).toHaveCount(1);

    // Take it off the board again, so the fake account is left as it was.
    await removeOnBoard.click();
    await expect(removeOnBoard).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the picker's Agents tab opens, and a made-up search finds nothing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    test.skip(!(await hasSkill(page)), "no skill on this account yet");

    await appsRegion(page).getByRole("button", { name: /^Add/ }).click();
    await page.getByRole("menuitem", { name: "Agent", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Agents", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(dialog.getByRole("link", { name: "Switch on built-in agents or make your own" })).toBeVisible();

    const search = dialog.getByRole("searchbox", { name: "Search agents" });
    await search.fill("zqxjvk-no-such-agent");
    await expect(dialog.getByText("Nothing matches.")).toBeVisible();
    await search.fill("");
    await page.keyboard.press("Escape");
    await expectHealthy(page, problems);
  });

  test("the page search finds nothing for a made-up term, and clearing it restores the search box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    test.skip(!(await hasSkill(page)), "no skill on this account yet");
    const search = page.getByRole("searchbox", { name: "Search pages by title or description" });
    await search.fill("zqxjvk-no-such-page");
    // A new skill has no items, so the board shows its empty message; the search result is the catalogue match count.
    await expect(page.getByText("0 pages match “zqxjvk-no-such-page”", { exact: true })).toBeVisible();
    await search.fill("");
    await expect(page.getByText("0 pages match “zqxjvk-no-such-page”", { exact: true })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Coach card offers Add coach for a new skill, and nothing is sent to a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/dashboard?view=skill");
    test.skip(!(await hasSkill(page)), "no skill on this account yet");
    const coach = page.locator("section[aria-labelledby='preview-coach']");
    await expect(coach.getByRole("heading", { name: "Coach", exact: true })).toBeVisible();
    // Only checked as visible and enabled: opening the coach chat or dialog can call a model.
    const add = coach.getByRole("button", { name: "Add coach" });
    const chat = coach.getByRole("link", { name: "Chat", exact: true });
    await expect(add.or(chat).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("deleting the sample skill on the Skills page returns the account to no skills", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/skills");
    // Delete every copy: an earlier run may have left more than one with this name.
    const rowName = `Delete ${SKILL}`;
    test.skip((await page.getByRole("button", { name: rowName }).count()) === 0, "the sample skill was not created in this run");
    for (let copies = await page.getByRole("button", { name: rowName }).count(); copies > 0; copies = await page.getByRole("button", { name: rowName }).count()) {
      await page.getByRole("button", { name: rowName }).first().click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("heading", { name: `${rowName}?` })).toBeVisible();
      await dialog.getByRole("button", { name: rowName }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("button", { name: rowName })).toHaveCount(copies - 1);
    }
    await page.goto("/dashboard?view=skill");
    await expect(page.getByRole("heading", { name: "Choose a skill" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
