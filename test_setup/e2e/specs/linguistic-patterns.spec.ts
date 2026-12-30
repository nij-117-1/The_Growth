import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/linguistic/patterns";
const STORAGE_KEY = "linguistic.patterns.v1";

// Fake drill set, written straight into the saved draft so no AI model is called.
// The drill round is shown from the saved result; Show pattern and the AI checks are never clicked.
const SEEDED_DRAFT = {
  form: { topic: "" },
  result: {
    pattern: "___ kudasai",
    pattern_reading: "",
    meaning: "Fake meaning: please give me ___",
    explanation: "Fake explanation: put the word before kudasai.",
    target_language: "Japanese",
    examples: [
      { sentence: "Fake water kudasai", reading: "", translation: "Fake: water, please" },
      { sentence: "Fake tea kudasai", reading: "", translation: "Fake: tea, please" },
    ],
    drills: [
      {
        cue: "Fake cue one: say water, please",
        word: "Fake water",
        word_reading: "",
        word_meaning: "fake water",
        answers: ["Fake water kudasai"],
        reading: "",
      },
      {
        cue: "Fake cue two: say tea, please",
        word: "Fake tea",
        word_reading: "",
        word_meaning: "fake tea",
        answers: ["Fake tea kudasai"],
        reading: "",
      },
      {
        cue: "Fake cue three: say juice, please",
        word: "Fake juice",
        word_reading: "",
        word_meaning: "fake juice",
        answers: ["Fake juice kudasai"],
        reading: "",
      },
    ],
  },
};

async function seedDraft(page: Page) {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
    },
    [STORAGE_KEY, JSON.stringify(SEEDED_DRAFT)],
  );
}

test.describe("/linguistic/patterns", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e213");
  });

  test("the page loads and shows the Pattern Drill heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Pattern Drill", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Take one sentence pattern and swap words until it comes easily.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state asks for a language pair first and keeps Show pattern disabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
    await expect(page.getByText("Your pattern will appear here")).toBeVisible();
    await expect(page.getByRole("button", { name: "Show pattern" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("the starter topics are shown and stay disabled until a pair is chosen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByText("Or start with a common one")).toBeVisible({ timeout: 20_000 });
    for (const label of ["Ask for something", "Say what I like", "Ask where something is", "Ask for the bill", "Say sorry or thank you"]) {
      await expect(page.getByRole("button", { name: label, exact: true })).toBeDisabled();
    }
    await expectHealthy(page, problems);
  });

  test("a fake topic can be typed into the optional field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const topic = page.getByLabel("What do you want to say? (optional)");
    await expect(topic).toBeVisible({ timeout: 20_000 });
    await topic.fill("Fake topic: ask for the bill");
    await expect(topic).toHaveValue("Fake topic: ask for the bill");
    // Show pattern is deliberately not clicked: it sends the request to an AI model.
    await expect(page.getByRole("button", { name: "Show pattern" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("a saved drill round shows the pattern, examples and the first cue, and a correct answer is accepted", async ({ page }) => {
    const problems = watchPage(page);
    await seedDraft(page);
    await page.goto(ROUTE);
    await expect(page.getByText("___ kudasai", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Fake water kudasai", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your turn: 1 of 3" })).toBeVisible();
    await expect(page.getByText("Fake cue one: say water, please")).toBeVisible();

    await page.getByLabel("Type the sentence in Japanese").fill("fake water kudasai");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Correct." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Check my version" })).toHaveCount(0);

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Your turn: 2 of 3" })).toBeVisible();
    await expect(page.getByText("Fake cue two: say tea, please")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a wrong answer shows the not-listed message, and Show answer reveals the answer", async ({ page }) => {
    const problems = watchPage(page);
    await seedDraft(page);
    await page.goto(ROUTE);
    const input = page.getByLabel("Type the sentence in Japanese");
    await expect(input).toBeVisible({ timeout: 20_000 });

    await input.fill("fake coffee please");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("That is not one of the listed answers.")).toBeVisible();
    // The AI check button is shown but not clicked: it sends the sentence to an AI model.
    await expect(page.getByRole("button", { name: "Check my version" })).toBeEnabled();

    await page.getByRole("button", { name: "Show answer", exact: true }).click();
    await expect(page.getByText("Here is the answer. It will come back in your review.")).toBeVisible();
    // Shown twice: once as the first example, once as the revealed answer.
    await expect(page.getByText("Fake water kudasai", { exact: true })).toHaveCount(2);
    await expectHealthy(page, problems);
  });

  test("finishing all three correct drills shows the score", async ({ page }) => {
    const problems = watchPage(page);
    await seedDraft(page);
    await page.goto(ROUTE);
    const answers = ["fake water kudasai", "fake tea kudasai", "fake juice kudasai"];
    for (let index = 0; index < answers.length; index += 1) {
      await expect(page.getByRole("heading", { name: `Your turn: ${index + 1} of 3` })).toBeVisible({ timeout: 20_000 });
      await page.getByLabel("Type the sentence in Japanese").fill(answers[index]);
      await page.getByRole("button", { name: "Check", exact: true }).click();
      await expect(page.getByText("Correct.")).toBeVisible();
      await page.getByRole("button", { name: index + 1 < answers.length ? "Next" : "Finish", exact: true }).click();
    }
    await expect(page.getByRole("status").filter({ hasText: "Drill finished: 3 of 3 right." })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("button", { name: "Drill again" })).toBeVisible();
    // Not clicked: Next pattern asks an AI model. No language pair is chosen for this account, so it is disabled.
    await expect(page.getByRole("button", { name: "Next pattern" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("Give me a different pattern is shown with a result, and stays disabled until a pair is chosen", async ({ page }) => {
    const problems = watchPage(page);
    await seedDraft(page);
    await page.goto(ROUTE);
    await expect(page.getByText("___ kudasai", { exact: true })).toBeVisible({ timeout: 20_000 });
    // Not clicked: it asks an AI model for a new pattern. No language pair is chosen for this account.
    await expect(page.getByRole("button", { name: "Give me a different pattern" })).toBeDisabled();
    await expectHealthy(page, problems);
  });
});
