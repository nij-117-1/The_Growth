import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Clicks Start once the page is interactive, and waits for the study phase before going on. */
async function startRound(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Study these" })).toBeVisible();
}

test.describe("/remember/memory", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e275");
  });

  test("the hub loads with its heading and one card per drill", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory");
    await expect(page.getByRole("heading", { name: "Memory Drills", level: 1 })).toBeVisible();
    for (const name of [/^Words\b/, /^Numbers\b/, /^Names and faces/, /^Shopping list/, /^Memory palace Save a route/]) {
      const card = page.getByRole("link", { name });
      await expect(card).toBeVisible();
      await expect(card).toContainText(/Level \d+ · (not tried yet|last round)/);
    }
    await expect(page.getByRole("link", { name: "My progress" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each drill card opens its drill and the back link returns to the hub", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory");
    const drills: [RegExp, string][] = [
      [/^Words\b/, "Words"],
      [/^Numbers\b/, "Numbers"],
      [/^Names and faces/, "Names and faces"],
      [/^Shopping list/, "Shopping list"],
    ];
    for (const [name, heading] of drills) {
      await page.goto("/remember/memory");
      await page.getByRole("link", { name }).click();
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      await page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "Memory Drills" }).click();
      await expect(page).toHaveURL(/\/remember\/memory\/?$/);
    }
    await page.getByRole("link", { name: /^Memory palace Save a route/ }).click();
    await expect(page.getByRole("heading", { name: "Memory Palace", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("words drill: study the list, type it back, and see the score", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const round = page.getByRole("region", { name: "Round" });
    await expect(round.getByRole("heading", { name: "Study these" })).toBeVisible();
    const words = await round.getByRole("listitem").allInnerTexts();
    expect(words.length).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByLabel("Words, separated by spaces, commas or new lines").fill(words.join("\n"));
    await page.getByRole("button", { name: "Check my answer" }).click();

    await expect(round.getByRole("heading", { name: `${words.length} of ${words.length} right` })).toBeVisible();
    // Again reads "Saving…" until the round is saved, so wait for the saved state first.
    await expect(page.getByText("Saved to your progress.")).toBeVisible({ timeout: 15_000 });
    await expect(round.getByRole("button", { name: "Again" })).toBeEnabled();
    await expect(page.getByText("This result could not be saved.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("numbers drill: type the digits back in order", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const round = page.getByRole("region", { name: "Round" });
    const shown = round.locator("p").filter({ hasText: /^\d[\d ]*\d$/ });
    await expect(shown).toBeVisible();
    const digits = (await shown.innerText()).replace(/\s/g, "");

    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByLabel("Digits").fill(digits);
    await page.getByRole("button", { name: "Check my answer" }).click();

    await expect(round.getByRole("heading", { name: `${digits.length} of ${digits.length} right` })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shopping list drill: type the items back in the same order", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await startRound(page);
    const round = page.getByRole("region", { name: "Round" });
    const items = await round.getByRole("listitem").allInnerTexts();
    expect(items.length).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Hide and recall" }).click();
    for (const [i, item] of items.entries()) {
      await page.getByLabel(`Item ${i + 1}`, { exact: true }).fill(item);
    }
    await page.getByRole("button", { name: "Check my answer" }).click();

    await expect(round.getByRole("heading", { name: `${items.length} of ${items.length} right` })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a finished drill can be saved to spaced review with a fake cue", async ({ page }) => {
    const problems = watchPage(page);
    // Saving a question needs an active master subject. The subject switcher lives on /learn, so add a fake
    // subject there if this account has none yet (the button only shows when there are no subjects).
    await page.goto("/learn");
    const addSubject = page.getByRole("banner").getByRole("button", { name: "Add subject" });
    if (await addSubject.isVisible()) {
      await addSubject.click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Name").fill("Test subject Orchard");
      await dialog.getByRole("button", { name: "Next" }).click();
      await dialog.getByRole("button", { name: "Add subject" }).click();
      await expect(dialog).toHaveCount(0);
    }
    await page.goto("/remember/memory/words");
    await startRound(page);
    const round = page.getByRole("region", { name: "Round" });
    const words = await round.getByRole("listitem").allInnerTexts();
    await page.getByRole("button", { name: "Hide and recall" }).click();
    await page.getByLabel("Words, separated by spaces, commas or new lines").fill(words.join(" "));
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(round.getByRole("heading", { name: /right$/ })).toBeVisible();

    await page.getByText("Now use it on something of yours").click();
    await page.getByLabel("Your cue, such as a name, a fact or a number you need").fill("Test cue Quill");
    await page.getByLabel("What you want to remember").fill("Test answer Harbour");
    await page.getByRole("button", { name: "Save to spaced review" }).click();
    await expect(page.getByText("Saved. It will come back for review.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
