import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/think/focus-memory";

/** Starts a session from the setup panel. */
async function start(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start 6 questions" }).click();
  await expect(page.getByRole("region", { name: "Question" })).toBeVisible();
}

/**
 * Answers one question with fake reading: reads the memory card on screen, types the digits
 * (reversed when the prompt asks), or picks the first option for pattern and spotting questions.
 */
async function answerOne(page: Page): Promise<void> {
  const section = page.getByRole("region", { name: "Question" });
  const hide = page.getByRole("button", { name: "Hide and answer" });
  let shown = "";
  if (await hide.isVisible()) {
    // Digit cards show "3 7 1 9". Pattern cards are drawn, so they have no match.
    shown = ((await section.textContent()) ?? "").match(/\d(?: \d)+/)?.[0] ?? "";
    await hide.click();
  }

  const digits = page.getByLabel("Your digits");
  if (await digits.isVisible()) {
    const prompt = (await page.locator("#think-prompt").textContent()) ?? "";
    const list = shown.split(" ");
    const typed = (prompt.includes("reverse") ? [...list].reverse() : list).join("");
    await digits.fill(typed);
    await page.getByRole("button", { name: "Check" }).click();
  } else {
    await section.locator("li button").first().click();
  }

  await expect(page.getByRole("status").getByText(/^(Right\.|Not quite\.)/)).toBeVisible();
  await page.getByRole("button", { name: /^(Next question|See result)$/ }).click();
}

/**
 * The question kind comes from a seed, so step through questions until a memory card of the
 * wanted kind is showing. Digit cards have digits on screen; any other card is a pattern.
 */
async function reachMemoryCard(page: Page, wantDigits: boolean): Promise<void> {
  const section = page.getByRole("region", { name: "Question" });
  for (let i = 0; i < 6; i++) {
    if (await page.getByRole("button", { name: "Hide and answer" }).isVisible()) {
      const hasDigits = /\d(?: \d)+/.test((await section.textContent()) ?? "");
      if (hasDigits === wantDigits) return;
    }
    await answerOne(page);
  }
  throw new Error(`no ${wantDigits ? "digit" : "pattern"} memory card in six questions`);
}

test.describe("/think/focus-memory", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e321");
  });

  test("the page loads with its title, blurb, setup options and a start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Focus and Memory" })).toBeVisible();
    await expect(page.getByText("Attention and short-term recall.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Think Drills" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start 6 questions" })).toBeEnabled();
    await expect(page.getByText("Focus and memory", { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /No time limit on memory questions/ })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Timed mode/ })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the skill row shows its progress as a level or as not tried yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    // A first visit shows "Not tried yet". After any session the row shows the level instead.
    await expect(page.getByText(/^(Not tried yet|Level \d+ of \d+ · \d+ of last \d+ right)$/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the two setup options can be switched on and off", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const untimed = page.getByRole("checkbox", { name: /No time limit on memory questions/ });
    const timed = page.getByRole("checkbox", { name: /Timed mode/ });

    await untimed.check();
    await expect(untimed).toBeChecked();
    await untimed.uncheck();
    await expect(untimed).not.toBeChecked();

    await timed.check();
    await expect(timed).toBeChecked();
    await timed.uncheck();
    await expect(timed).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("a digit memory card hides on demand, and the typed answer is checked only when filled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("checkbox", { name: /No time limit on memory questions/ }).check();
    await start(page);
    await reachMemoryCard(page, true);

    const section = page.getByRole("region", { name: "Question" });
    await expect(section.getByText(/Question \d of 6 · Focus and memory · level \d+/)).toBeVisible();
    await expect(section.getByText("Remember this.", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Hide and answer" }).click();
    const input = page.getByLabel("Your digits");
    await expect(input).toBeVisible();
    const check = page.getByRole("button", { name: "Check" });
    await expect(check).toBeDisabled();
    await input.fill("0");
    await expect(check).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("timed mode says how long the memory card stays up, then hides it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("checkbox", { name: /Timed mode/ }).check();
    await start(page);
    await reachMemoryCard(page, false);

    const section = page.getByRole("region", { name: "Question" });
    await expect(section.getByText(/Remember this \(hides after \d+ seconds\)\./)).toBeVisible();
    // The card hides by itself. Hide and answer goes away, and the answer controls appear.
    await expect(page.getByRole("button", { name: "Hide and answer" })).toHaveCount(0, { timeout: 15_000 });
    await expect(section.locator("#think-prompt, li button").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a full untimed session runs through six questions to a result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("checkbox", { name: /No time limit on memory questions/ }).check();
    await start(page);

    for (let i = 0; i < 6; i++) {
      await expect(page.getByRole("region", { name: "Question" }).getByText(`Question ${i + 1} of 6 ·`)).toBeVisible();
      await answerOne(page);
    }

    await expect(page.getByText(/^Done: \d+ of 6 right\.$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go again" })).toBeVisible();
    await expect(page.getByText("Your latest result could not be saved", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
