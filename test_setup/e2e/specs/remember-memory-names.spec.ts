import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/remember/memory/names";

/** Reads the study cards as { name, description } pairs, in the order they are shown. */
async function readStudyCards(page: Page): Promise<{ name: string; description: string }[]> {
  return page.locator('section[aria-label="Round"] ul li').evaluateAll((items) =>
    items.map((item) => ({
      name: item.querySelector("span.block")?.textContent?.trim() ?? "",
      description: item.querySelector("span.text-muted-foreground")?.textContent?.trim() ?? "",
    })),
  );
}

/**
 * Saving to spaced review needs an active master subject. The fake account starts with none, so
 * set one up on the Learn page (the same way the other remember specs do), without any model call.
 */
async function ensureMasterSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  const addFirst = page.getByRole("button", { name: "Add your first subject", exact: true });
  const select = page.getByRole("button", { name: "Select and continue" }).first();
  const inUse = page.getByText("In use", { exact: true });
  await expect(addFirst.or(select).or(inUse)).toBeVisible({ timeout: 20_000 });

  if ((await addFirst.count()) > 0) {
    await addFirst.click();
    const dialog = page.getByRole("dialog", { name: "Add master subject" });
    await dialog.getByLabel("Name", { exact: true }).fill("E2E Fake Names Basics");
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 20_000 });
    await expect(inUse.or(select).first()).toBeVisible({ timeout: 20_000 });
  }

  if ((await inUse.count()) === 0) {
    await select.click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  }
}

/** Starts a round and hides the study cards, so the recall form is on screen. */
async function startAndHide(page: Page): Promise<{ name: string; description: string }[]> {
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("button", { name: "Hide and recall" })).toBeVisible();
  const cards = await readStudyCards(page);
  expect(cards.length).toBeGreaterThanOrEqual(3);
  await page.getByRole("button", { name: "Hide and recall" }).click();
  await expect(page.getByRole("heading", { name: "Who is each person?" })).toBeVisible();
  return cards;
}

test.describe("/remember/memory/names", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e285");
  });

  test("the page loads and shows its heading, tip and first-run level", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Names and faces" })).toBeVisible();
    await expect(page.getByText("Meet some people, then name each one from their picture.")).toBeVisible();
    await expect(page.getByText("Technique:")).toBeVisible();
    await expect(page.getByText(/Level \d+: \d+ people\./)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the back link returns to Memory Drills", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Memory Drills" }).click();
    await expect(page).toHaveURL(/\/remember\/memory$/);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a round shows people with a name and a picture, then hides them for recall", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const cards = await startAndHide(page);
    expect(new Set(cards.map((c) => c.name)).size).toBe(cards.length);
    expect(cards.every((c) => c.description.length > 0)).toBe(true);
    await expect(page.getByText(/Name of the person who/)).toHaveCount(cards.length);
    await expectHealthy(page, problems);
  });

  test("typing the right names scores every person and lists them as right", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const cards = await startAndHide(page);
    for (const card of cards) {
      await page.getByLabel(`Name of the person who ${card.description}`).fill(card.name);
    }
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByRole("heading", { name: `${cards.length} of ${cards.length} right` })).toBeVisible();
    await expect(page.getByText("Right", { exact: true })).toHaveCount(cards.length);
    for (const card of cards) {
      await expect(page.getByText(`Who ${card.description}`, { exact: true })).toBeVisible();
    }
    await expect(page.getByText(/Level \d+ ·|Staying at level|Up to level|Down to level/).first()).toBeVisible();
    await expect(page.getByText("This result could not be saved.")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an empty answer asks for confirmation, then wrong names are marked as missed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const cards = await startAndHide(page);
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByText(/Nothing typed yet/)).toBeVisible();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByRole("heading", { name: `0 of ${cards.length} right` })).toBeVisible();
    await expect(page.getByText("Missed", { exact: true })).toHaveCount(cards.length);
    for (const card of cards) {
      await expect(page.getByText(card.name, { exact: true }).first()).toBeVisible();
    }
    await expectHealthy(page, problems);
  });

  test("Again starts a fresh round, and the own-question form saves a cue", async ({ page }) => {
    const problems = watchPage(page);
    await ensureMasterSubject(page);
    await page.goto(ROUTE);
    await startAndHide(page);
    // An empty answer needs two presses: the first only shows the warning.
    await page.getByRole("button", { name: "Check my answer" }).click();
    await page.getByRole("button", { name: "Check my answer" }).click();
    await expect(page.getByRole("button", { name: "Again" })).toBeEnabled();

    // The own-question form only appears on the result screen, so save from here.
    await page.getByText("Now use it on something of yours").click();
    await page.getByLabel("Your cue, such as a name, a fact or a number you need").fill("Test cue for names drill");
    await page.getByLabel("What you want to remember").fill("Test answer for names drill");
    await page.getByRole("button", { name: "Save to spaced review" }).click();
    await expect(page.getByText("Saved. It will come back for review.")).toBeVisible();

    await page.getByRole("button", { name: "Again" }).click();
    await expect(page.getByRole("heading", { name: "Study these" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide and recall" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
