import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/linguistic/language-tester/fib";
const STORAGE_KEY = "linguistic.language-tester.fib.v1";

// Fake practice set, written straight into the saved draft so no AI model is called.
const SEEDED_DRAFT = {
  form: {
    level: "B1",
    num_questions: 2,
    scenario: "At the pharmacy",
    user_details: "A fake traveller",
    custom_instructions: "",
  },
  result: {
    id: "e2e-fib-set-1",
    pair: { native: "English", target: "Spanish" },
    level: "B1",
    questions: [
      {
        sentence: "Fake sentence one has a ___ in it.",
        correct_word: "blue",
        hint: "a colour",
        context_clue: "Describing a fake sky",
      },
      {
        sentence: "Fake sentence two has a second ___ in it.",
        correct_word: "green",
        hint: "",
        context_clue: "",
      },
    ],
    progress: {},
  },
  savedAt: "2026-01-01T00:00:00.000Z",
};

/** Opens the page, then saves the fake practice set to local storage and reloads so it shows. */
async function openWithSeededSet(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await page.evaluate(
    ([key, draft]) => window.localStorage.setItem(key, JSON.stringify(draft)),
    [STORAGE_KEY, SEEDED_DRAFT] as const,
  );
  await page.reload();
}

test.describe("/linguistic/language-tester/fib", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e208");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Fill in the Blank" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Start practice" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the settings form and the privacy note", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByLabel("Level")).toBeVisible();
    await expect(page.getByLabel("Situation")).toBeVisible();
    await expect(page.getByText("Questions", { exact: true })).toBeVisible();
    await expect(page.getByText(/sent to the AI model/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run empty state shows the prompt and example starts without running them", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByText("Your sentences appear here")).toBeVisible();
    await expect(page.getByRole("button", { name: "At the pharmacy" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Booking a hotel room" }).first()).toBeVisible();
    // Example buttons call the AI model, so they are only checked for being shown, never clicked.
    await expectHealthy(page, problems);
  });

  test("a saved practice set shows its sentences and hints without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSeededSet(page);
    // The gap is an answer field inside the sentence, so the text is split around it.
    await expect(page.getByText("Fake sentence one has a", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Missing word in sentence 1")).toBeVisible();
    await expect(page.getByText("Fake sentence two has a second", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Missing word in sentence 2")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "0 of 2 correct" })).toBeVisible();

    await page.getByRole("button", { name: "Show hint" }).first().click();
    await expect(page.getByText("Hint: a colour")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Show answer reveals the word and counts the sentence as done", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSeededSet(page);
    await page.getByRole("button", { name: "Show answer" }).first().click();
    await expect(page.getByText("Answer:", { exact: false }).first()).toContainText("blue");
    await expect(page.getByRole("status").filter({ hasText: "1 to go" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing the exact missing word and pressing Enter marks it correct", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSeededSet(page);
    const input = page.getByLabel("Missing word in sentence 2");
    await input.fill("green");
    await input.press("Enter");
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "1 of 2 correct" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("First letter shows the first letter and the number of letters, without a model call", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSeededSet(page);
    await page.getByRole("button", { name: "First letter" }).first().click();
    // "blue" has four letters.
    await expect(page.getByText(/First letter:\s*b___\s*\(4 letters\)/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a finished set shows the summary with the missed sentence, and Retry keeps the right answers", async ({ page }) => {
    const problems = watchPage(page);
    await openWithSeededSet(page);
    await page.getByRole("button", { name: "Show answer" }).first().click();
    const input = page.getByLabel("Missing word in sentence 2");
    await input.fill("green");
    await input.press("Enter");

    await expect(page.getByText("Set finished: 1 of 2 right.")).toBeVisible();
    await expect(page.getByText("Not right yet, with the word filled in:")).toBeVisible();
    await page.getByRole("button", { name: "Retry missed (1)" }).click();

    await expect(page.getByLabel("Missing word in sentence 1")).toBeVisible();
    await expect(page.getByText("Set finished", { exact: false })).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "1 of 2 correct, 1 to go" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
