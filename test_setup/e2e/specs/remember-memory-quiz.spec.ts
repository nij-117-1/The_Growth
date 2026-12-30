import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake, invented text only. A per-run tag keeps each run's question on its own topic.
const run = Date.now().toString(36);
const topic = `Quiz Topic ${run}`;
const question = `What is the capital of Zorbania ${run}?`;
const answer = `Glimmerton, a fictional city ${run}`;

const NO_SUBJECT = "Choose a master subject first from the Learn page.";
const ADDED = "Added 1 question to your bank.";

/** Adds one fake master subject from /learn. The first one added becomes the active subject. */
async function addFakeSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  // Buttons are server-rendered before React attaches their handlers. A click that lands too early does
  // nothing, so wait for the page to settle and retry each step until its result shows.
  await page.waitForLoadState("networkidle");
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    await page.getByRole("button", { name: "Add subject" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByLabel("Name", { exact: true }).fill(`Fake Memory Subject ${run}`);
  await expect(async () => {
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  await expect(async () => {
    await page.getByRole("button", { name: "Skip and add", exact: true }).click();
    await expect(dialog).toHaveCount(0, { timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
}

/**
 * Adds one hand-written question on its own topic, through the Question Bank form (no model).
 * Questions are saved under the active master subject. If the account has none, the first save
 * is refused, so this adds a fake subject from /learn and saves again.
 */
async function addQuestion(page: Page): Promise<void> {
  const fill = async () => {
    await page.goto("/remember/memory-questions");
    await page.getByText("Write your own question", { exact: true }).click();
    await page.getByLabel("Question", { exact: true }).fill(question);
    await page.getByLabel("Answer", { exact: true }).fill(answer);
    await page.getByRole("combobox", { name: "Topic (optional)", exact: true }).fill(topic);
    await page.getByRole("button", { name: "Add question" }).click();
  };
  await fill();
  const outcome = page.getByText(ADDED).or(page.getByText(NO_SUBJECT));
  await expect(outcome).toBeVisible();
  if (await page.getByText(NO_SUBJECT).isVisible()) {
    await addFakeSubject(page);
    await fill();
  }
  await expect(page.getByText(ADDED)).toBeVisible();
}

// Serial: the caught-up and early-practice tests use the question that the answer test seeds and answers.
test.describe.serial("/remember/memory-quiz", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e279");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-quiz");
    await expect(page.getByRole("heading", { name: "Memory Quiz", level: 1 })).toBeVisible();
    await expect(page.locator("header").getByRole("link", { name: "Question Bank" })).toHaveAttribute("href", "/remember/memory-questions");
    await expectHealthy(page, problems);
  });

  test("the Memory tab bar lists its tabs and marks Today as the current page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-quiz");
    const nav = page.getByRole("navigation", { name: "Memory" });
    await expect(nav.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Question bank" })).toHaveAttribute("href", "/remember/memory-questions");
    await expect(nav.getByRole("link", { name: "Saved sets" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Create mnemonics" })).toBeVisible();
    await nav.getByRole("link", { name: "Question bank" }).click();
    await expect(page.getByRole("heading", { name: "Question Bank" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a topic with no questions shows the empty state with a link to the Question Bank", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-quiz?topic=${encodeURIComponent(`No such topic ${run}`)}`);
    await expect(page.getByText("No questions to quiz yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to Question Bank" })).toHaveAttribute("href", "/remember/memory-questions");
    await expectHealthy(page, problems);
  });

  test("a question is shown, revealed with a typed answer, and marked as known", async ({ page }) => {
    const problems = watchPage(page);
    await addQuestion(page);

    await page.goto(`/remember/memory-quiz?topic=${encodeURIComponent(topic)}`);
    await expect(page.getByRole("heading", { name: question, level: 2 })).toBeVisible();
    await expect(page.getByText(topic, { exact: true }).first()).toBeVisible();

    await page.getByLabel("Your answer (optional)").fill("Glimmerton");
    await page.getByRole("button", { name: "Show answer" }).click();
    await expect(page.getByText("Your answer", { exact: true })).toBeVisible();
    await expect(page.getByText("Glimmerton", { exact: true })).toBeVisible();
    await expect(page.getByText(answer, { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "I knew it" }).click();
    await expect(page.getByText("This session: 1 knew, 0 missed, 0 skipped")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("after the only due question is answered, the page says caught up and offers early practice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-quiz?topic=${encodeURIComponent(topic)}`);
    await expect(page.getByText("You're caught up")).toBeVisible();
    await expect(page.getByText("Next review:")).toBeVisible();
    await expect(page.getByRole("button", { name: "Practise early" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("practise early shows a question that is not due, and can return to the due queue", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-quiz?topic=${encodeURIComponent(topic)}`);
    await page.getByRole("button", { name: "Practise early" }).click();
    await expect(page.getByText("Practising early: these are not due yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: question, level: 2 })).toBeVisible();
    await page.getByRole("button", { name: "Back to due questions" }).click();
    await expect(page.getByText("You're caught up")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the topic chooser marks the current topic and links back to all topics", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`/remember/memory-quiz?topic=${encodeURIComponent(topic)}`);
    const chooser = page.getByRole("navigation", { name: "Quiz by topic" });
    await expect(chooser.getByRole("link", { name: new RegExp(`^${topic}`) })).toHaveAttribute("aria-current", "page");
    await expect(chooser.getByRole("link", { name: /^All topics/ })).toHaveAttribute("href", "/remember/memory-quiz");
    await expectHealthy(page, problems);
  });
});
