import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const DRILLS = [
  { slug: "words", title: "Words", tip: "Link the words into one silly story." },
  { slug: "numbers", title: "Numbers", tip: "Chunking: read the digits in groups of two or three" },
  { slug: "names", title: "Names and faces", tip: "Say the name, pick the standout feature" },
  { slug: "list", title: "Shopping list", tip: "Chain the items" },
];

/** Starts a round and waits for the study phase. */
async function startRound(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Study these" })).toBeVisible();
}

/** Moves from the study phase to the recall form. */
async function hideAndRecall(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Hide and recall", exact: true }).click();
  await expect(page.getByRole("button", { name: "Check my answer", exact: true })).toBeVisible();
}

test.describe("/remember/memory/[exercise]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e283");
  });

  test("an unknown drill name shows the Page not found screen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/not-a-drill");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each drill opens with its title, technique tip, level and Start button", async ({ page }) => {
    const problems = watchPage(page);
    for (const drill of DRILLS) {
      await page.goto(`/remember/memory/${drill.slug}`);
      await expect(page.getByRole("heading", { level: 1, name: drill.title, exact: true })).toBeVisible();
      await expect(page.getByText(drill.tip, { exact: false })).toBeVisible();
      await expect(page.getByText(/^Level \d+: \d+ /)).toBeVisible();
      await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });

  test("words: study the list, type it back, and see a score", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await page.getByRole("region", { name: "Round" }).getByRole("listitem").allTextContents();
    expect(words.length).toBeGreaterThan(0);
    await hideAndRecall(page);
    await page.getByLabel("Words, separated by spaces, commas or new lines").fill(words.join(" "));
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${words.length} of ${words.length} right` })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Saved to your progress.")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Again", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Next: / })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("numbers: study the digits, type them in order, and see a score", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/numbers");
    await startRound(page);
    const shown = await page.locator("p.font-mono").innerText();
    const digits = shown.replace(/\s+/g, "");
    expect(digits).toMatch(/^\d+$/);
    await hideAndRecall(page);
    await page.getByLabel("Digits", { exact: true }).fill(digits);
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${digits.length} of ${digits.length} right` })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("names and faces: match each name to its description and see a score", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/names");
    await startRound(page);
    const people = new Map<string, string>();
    const cards = page.getByRole("region", { name: "Round" }).getByRole("listitem");
    const count = await cards.count();
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      const name = (await card.locator("span.block").innerText()).trim();
      const description = (await card.locator("span.text-muted-foreground").innerText()).trim();
      people.set(description, name);
    }
    expect(people.size).toBeGreaterThan(0);
    await hideAndRecall(page);
    for (const [description, name] of people) {
      await page.getByLabel(`Name of the person who ${description}`, { exact: true }).fill(name);
    }
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${people.size} of ${people.size} right` })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("shopping list: type the items back in order, and an empty first check asks for a second press", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/list");
    await startRound(page);
    const items = await page.getByRole("region", { name: "Round" }).locator("ol li").allTextContents();
    expect(items.length).toBeGreaterThan(0);
    await hideAndRecall(page);

    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByText("Nothing typed yet.", { exact: false })).toBeVisible();

    for (let i = 0; i < items.length; i++) {
      await page.getByLabel(`Item ${i + 1}`, { exact: true }).fill(items[i]);
    }
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: `${items.length} of ${items.length} right` })).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });

  test("after a round, 'Now use it on something of yours' explains when no master subject is set", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory/words");
    await startRound(page);
    const words = await page.getByRole("region", { name: "Round" }).getByRole("listitem").allTextContents();
    await hideAndRecall(page);
    await page.getByLabel("Words, separated by spaces, commas or new lines").fill(words.join(" "));
    await page.getByRole("button", { name: "Check my answer", exact: true }).click();
    await expect(page.getByRole("heading", { name: /right$/ })).toBeVisible({ timeout: 15_000 });

    await page.getByText("Now use it on something of yours", { exact: true }).click();
    await page.getByLabel("Your cue, such as a name, a fact or a number you need").fill("Harbour at Lake Mira");
    await page.getByLabel("What you want to remember", { exact: true }).fill("Opened in 1984");
    await page.getByRole("button", { name: "Save to spaced review", exact: true }).click();
    // This fake account has no active master subject, so the app asks for one instead of saving.
    await expect(page.getByText("Choose a master subject first from the Learn page.")).toBeVisible({ timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
