import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const WORDS_LABEL = "Words, separated by spaces, commas or new lines";

/** Reads the words shown in the study phase, in the order they appear. */
async function studiedWords(page: Page): Promise<string[]> {
  const items = page.getByRole("region", { name: "Round" }).locator("ul li");
  await expect(items.first()).toBeVisible();
  return items.allInnerTexts();
}

/** Starts a round and waits for the study phase. */
async function startRound(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Study these" })).toBeVisible();
}

/** Moves from the study phase to the recall form. */
async function hideAndRecall(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Hide and recall", exact: true }).click();
  await expect(page.getByLabel(WORDS_LABEL, { exact: true })).toBeVisible();
}

test.describe("/remember/memory/words", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e288");
  });

  test("the page loads with the Words heading, technique tip, level and Start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await expect(page.getByRole("heading", { level: 1, name: "Words", exact: true })).toBeVisible();
    await expect(page.getByText("Link the words into one silly story", { exact: false })).toBeVisible();
    await expect(page.getByText(/^Level \d+: \d+ words\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Memory Drills" })).toHaveAttribute("href", "/remember/memory");
    await expectHealthy(page, problems);
  });

  test("study shows a list of words, then the recall box appears after Hide and recall", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await studiedWords(page);
    expect(words.length).toBeGreaterThanOrEqual(6);
    await expect(page.getByText("Study time:", { exact: false })).toBeVisible();
    await hideAndRecall(page);
    await expect(page.getByRole("heading", { name: new RegExp(`^Type the ${words.length} words, in any order$`) })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing every word back scores all of them right", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await studiedWords(page);
    await hideAndRecall(page);
    await page.getByLabel(WORDS_LABEL, { exact: true }).fill(words.join(" "));
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${words.length} of ${words.length} right` })).toBeVisible();
    await expect(page.getByRole("button", { name: "Again", exact: true })).toBeEnabled({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("leaving a word out and adding an invented one shows the miss and the extra word", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await studiedWords(page);
    await hideAndRecall(page);
    const typed = [...words.slice(1), "Zorblax"];
    await page.getByLabel(WORDS_LABEL, { exact: true }).fill(typed.join(", "));
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${words.length - 1} of ${words.length} right` })).toBeVisible();
    await expect(page.getByText("Not on the list: Zorblax", { exact: false })).toBeVisible();
    await expect(page.getByText("Missed", { exact: true }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("submitting an empty answer asks for confirmation before showing the answers", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    await hideAndRecall(page);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Nothing typed yet" })).toBeVisible();
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: /of \d+ right$/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Now use it on something of yours panel asks for a master subject when none is set", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await studiedWords(page);
    await hideAndRecall(page);
    await page.getByLabel(WORDS_LABEL, { exact: true }).fill(words.join(" "));
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("button", { name: "Again", exact: true })).toBeEnabled({ timeout: 20_000 });
    await page.getByText("Now use it on something of yours", { exact: true }).click();
    await page.getByLabel("Your cue, such as a name, a fact or a number you need").fill("Fake cue Quorvel");
    await page.getByLabel("What you want to remember", { exact: true }).fill("Fake answer Blimster");
    await page.getByRole("button", { name: "Save to spaced review", exact: true }).click();
    // This fake account has no master subject yet, so the app refuses the save and points to the Learn page.
    await expect(page.getByRole("alert").filter({ hasText: "Choose a master subject first from the Learn page." })).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
