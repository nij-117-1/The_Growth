import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/personal/motivation";

const QUOTE_KEY = "learning.motivation.quote.v1";
const QUOTE_HISTORY_KEY = "learning.motivation.quote.history.v1";
const REFLECT_KEY = "learning.motivation.reflect.v1";
const REFLECT_HISTORY_KEY = "learning.motivation.reflect.history.v1";

// Fake saved results. They are written straight into this browser's localStorage so the
// page shows them without calling an AI model.
const FAKE_QUOTE = {
  quote: "Fake courage line for testing only.",
  author_persona: "Invented Mentor",
  actionable_insight: "Take one small step today.",
  current_date: "2026-12-29",
  source: "llm",
  seed_topic: "Courage",
  quote_type: "stoic",
};

const FAKE_REFLECTION = {
  prompts: ["What is one fear you can name today?", "What would a calm friend tell you?"],
  perspective_shift: "Progress still counts when it is small.",
  answers: [],
};

async function seedLocalStorage(page: Page, entries: Record<string, unknown>): Promise<void> {
  await page.goto("/");
  await page.evaluate((items) => {
    for (const [key, value] of Object.entries(items)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }, entries);
}

function savedDraft(form: Record<string, unknown>, result: unknown) {
  return { form, result, savedAt: new Date().toISOString() };
}

test.describe("/personal/motivation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa136");
  });

  test("the page loads and shows its heading and both tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Motivational Quote" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Quote" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Reflect" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Reflect tab opens the Reflection Journal and the URL follows", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByRole("tab", { name: "Reflect" }).click();
    await expect(page).toHaveURL(/tool=reflect/);
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();
    await expect(page.getByLabel("Goal or Value to Focus On")).toBeVisible();
    await expect(page.getByText("No prompts yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the quote form shows mood chips, and a mood fills the feeling box", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "Motivational Quote" })).toBeVisible();
    await expect(page.getByText("No quote yet")).toBeVisible();

    const feeling = page.getByLabel("How are you feeling?");
    await expect(feeling).toBeVisible();
    const chips = page.getByRole("group", { name: "Quick moods" });
    await chips.getByRole("button", { name: "Overwhelmed" }).click();
    await expect(feeling).toHaveValue("Overwhelmed");

    // Submit is visible and enabled, but not clicked: it sends the feeling to the AI model.
    await expect(page.getByRole("button", { name: "Get my quote" })).toBeEnabled();
  });

  test("choosing the Quote API source swaps the AI fields for keyword and author filters", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByLabel("How are you feeling?")).toBeVisible();

    await page.getByLabel("Quote Source").click();
    await page.getByRole("option", { name: "Quote API (random, no AI)" }).click();

    await expect(page.getByLabel("Keyword (optional)")).toBeVisible();
    await expect(page.getByLabel("Author (optional)")).toBeVisible();
    await expect(page.getByLabel("How are you feeling?")).toHaveCount(0);
    // Not clicked: "Get a quote" fetches from ZenQuotes, an outside service.
    await expect(page.getByRole("button", { name: "Get a quote" })).toBeEnabled();
  });

  test("the reflection form blocks an empty goal with a message and no model call", async ({ page }) => {
    await page.goto(`${ROUTE}?tool=reflect`);
    await expect(page.getByRole("heading", { name: "Reflection Journal" })).toBeVisible();

    await page.getByLabel("Goal or Value to Focus On").fill("");
    await page.getByRole("button", { name: "Get my questions" }).click();
    await expect(page.getByText("Goal or value is required")).toBeVisible();
    await expect(page.getByText("No prompts yet")).toBeVisible();
  });

  test("a saved quote and its history show on the Quote tab, and a favourite can be toggled", async ({ page }) => {
    await seedLocalStorage(page, {
      [QUOTE_KEY]: savedDraft(
        {
          quote_source: "llm",
          seed_topic: "Courage",
          quote_type: "stoic",
          user_feeling: "Overwhelmed by a deadline",
          api_keyword: "",
          api_author: "",
        },
        FAKE_QUOTE,
      ),
      [QUOTE_HISTORY_KEY]: [
        { id: "e2e-quote-1", savedAt: new Date().toISOString(), starred: false, result: FAKE_QUOTE },
      ],
    });

    const problems = watchPage(page);
    await page.goto(ROUTE);
    // exact: the history row shows the same words wrapped in curly quotes, so this matches the result only.
    await expect(page.getByText("Fake courage line for testing only.", { exact: true })).toBeVisible();
    await expect(page.getByText("Take one small step today.")).toBeVisible();
    await expect(page.getByText("No quote yet")).toHaveCount(0);

    await page.getByText("Quote history").click();
    await expect(page.getByText("1 saved")).toBeVisible();
    // exact: "Clear history (keep favourites)" also contains the word.
    const favourite = page.getByRole("button", { name: "Favourite", exact: true });
    await expect(favourite).toHaveAttribute("aria-pressed", "false");
    await favourite.click();
    await expect(favourite).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("1 saved · 1 favourite")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the reflection journal shows saved prompts and lets the learner write an answer", async ({ page }) => {
    await seedLocalStorage(page, {
      [REFLECT_KEY]: savedDraft(
        { current_mood: "Anxious about work", goal_alignment: "Creative independence", recent_patterns: "" },
        FAKE_REFLECTION,
      ),
      [REFLECT_HISTORY_KEY]: [
        { id: "e2e-reflect-1", savedAt: new Date().toISOString(), starred: false, result: FAKE_REFLECTION },
      ],
    });

    const problems = watchPage(page);
    await page.goto(`${ROUTE}?tool=reflect`);
    await expect(page.getByRole("heading", { name: "Journaling Prompts" })).toBeVisible();
    // Scoped to the answer list: the history row repeats the same prompt text.
    await expect(page.locator("ol").getByText("What is one fear you can name today?")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Perspective Shift" })).toBeVisible();

    const answer = page.getByLabel("Your answer to question 1");
    await answer.fill("A fake deadline worry about a demo.");
    await expect(answer).toHaveValue("A fake deadline worry about a demo.");
    await expect(page.getByRole("button", { name: "Copy prompt 2" })).toBeVisible();
    // Not clicked: "Save to notes" creates a note, and "Get my questions" calls the AI model.
    await expect(page.getByRole("button", { name: /save to notes/i })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("clearing history asks first, and Cancel keeps the saved entry", async ({ page }) => {
    await seedLocalStorage(page, {
      [QUOTE_KEY]: savedDraft(
        { quote_source: "llm", seed_topic: "Courage", quote_type: "stoic", user_feeling: "Tired", api_keyword: "", api_author: "" },
        FAKE_QUOTE,
      ),
      [QUOTE_HISTORY_KEY]: [
        { id: "e2e-quote-2", savedAt: new Date().toISOString(), starred: false, result: FAKE_QUOTE },
      ],
    });

    await page.goto(ROUTE);
    // Wait for the seeded history to load before opening it (it is read after hydration).
    await expect(page.getByText("1 saved", { exact: true })).toBeVisible();
    await page.getByText("Quote history").click();
    await page.getByRole("button", { name: "Clear history (keep favourites)" }).click();
    await expect(page.getByText("Clear 1 unstarred result? 0 favourites stay.")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Clear 1 unstarred result?")).toHaveCount(0);
    await expect(page.getByText("1 saved")).toBeVisible();
  });

  test("first run: empty quote and reflection states and an empty history note", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByText("No quote yet")).toBeVisible();
    await expect(page.getByText("0 saved")).toBeVisible();

    await page.getByRole("tab", { name: "Reflect" }).click();
    await expect(page.getByText("No prompts yet")).toBeVisible();
    await expect(page.getByText("Reflection history")).toBeVisible();
  });
});
