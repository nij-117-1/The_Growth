import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake, invented text only. A per-run tag keeps each run's questions easy to find and avoids clashes.
const run = Date.now().toString(36);
const topic = `Quiz Topic ${run}`;
const question = `What is the capital of Zorbania ${run}?`;
const answer = `Glimmerton, a fictional city ${run}`;
const subjectName = `Zorbania Studies ${run}`;

/** Matches a link whose name starts with this text. Topic-card links are named "Quiz …", so they never match. */
function questionLink(text: string): RegExp {
  return new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
}

/**
 * Saving a question needs an active master subject (the account starts with none). Creates one fake
 * subject on the Learn page if the account has none, and selects it. Uses the app's own controls only.
 */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  const addFirst = page.getByRole("button", { name: "Add your first subject" });
  const select = page.getByRole("button", { name: "Select and continue" }).first();
  const openDashboard = page.getByRole("button", { name: "Open dashboard" });
  await expect(addFirst.or(select).or(openDashboard).first()).toBeVisible();

  if (await addFirst.isVisible()) {
    await addFirst.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(subjectName);
    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Add subject" }).click();
    // A new subject is selected at once, so the page then offers "Open dashboard" instead.
    await expect(openDashboard.or(select).first()).toBeVisible({ timeout: 20_000 });
  }
  if (await select.isVisible()) {
    await select.click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
  }
}

test.describe("/remember/memory-questions", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e277");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-questions");
    await expect(page.getByRole("heading", { name: "Question Bank" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the generate panel opens and its button is set up, without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-questions");
    const content = page.getByLabel("Content to turn into questions");
    if (!(await content.isVisible())) {
      await page.getByText("Generate new questions", { exact: true }).click();
    }
    await expect(content).toBeVisible();
    // Not clicked: "Generate questions" sends the text to the AI model.
    const generate = page.getByRole("button", { name: "Generate questions" });
    await expect(generate).toBeDisabled();
    // Retry the fill until it sticks: typing before the page has hydrated can be reset by React.
    await expect(async () => {
      await content.fill("Zorbania has a fictional capital.");
      await expect(generate).toBeEnabled({ timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await expect(page.getByLabel("Question type")).toBeVisible();
    await expect(page.getByLabel("How many")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a hand-written question is added with its topic and a quiz link", async ({ page }) => {
    const problems = watchPage(page);
    await ensureActiveSubject(page);
    await page.goto("/remember/memory-questions");
    await page.getByText("Write your own question", { exact: true }).click();
    await page.getByLabel("Question", { exact: true }).fill(question);
    await page.getByLabel("Answer", { exact: true }).fill(answer);
    await page.getByLabel("Topic (optional)", { exact: true }).fill(topic);
    await page.getByRole("button", { name: "Add question" }).click();

    await expect(page.getByText("Added 1 question to your bank.")).toBeVisible();
    await expect(page.getByRole("link", { name: questionLink(question) })).toBeVisible();
    await expect(page.getByRole("link", { name: /Start quiz/ }).first()).toHaveAttribute("href", "/remember/memory-quiz");
    await expectHealthy(page, problems);
  });

  test("search and the topic filter narrow the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-questions");
    const search = page.getByLabel("Search questions");
    await search.fill(`Zorbania ${run}`);
    await expect(page.getByRole("link", { name: questionLink(question) })).toBeVisible();

    await search.fill(`no such question ${run}`);
    await expect(page.getByText("No questions match your search or topic.")).toBeVisible();

    await search.fill("");
    await page.getByLabel("Filter by topic").selectOption(topic);
    await expect(page.getByRole("link", { name: "Quiz this topic" }).first()).toHaveAttribute(
      "href",
      `/remember/memory-quiz?topic=${encodeURIComponent(topic)}`,
    );
    await expectHealthy(page, problems);
  });

  test("a topic card filters the list, shows as pressed, and links to its quiz", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-questions");
    const card = page.getByRole("button", { name: new RegExp(`^${topic}`) });
    if (!(await card.isVisible())) {
      // The topics list is collapsed when the bank has more than four topics.
      await page.locator("summary", { hasText: "Topics" }).click();
    }
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Filter by topic")).toHaveValue(topic);
    await expect(page.getByRole("link", { name: `Quiz ${topic}` })).toHaveAttribute(
      "href",
      `/remember/memory-quiz?topic=${encodeURIComponent(topic)}`,
    );

    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByLabel("Filter by topic")).toHaveValue("__all__");
    await expectHealthy(page, problems);
  });

  test("a question opens, reveals its answer, and can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/remember/memory-questions");
    await page.getByRole("link", { name: questionLink(question) }).click();

    await expect(page).toHaveURL(/\/remember\/memory-questions\/[^/]+$/);
    await expect(page.getByRole("heading", { name: question })).toBeVisible();
    await expect(page.getByText(answer)).toHaveCount(0);

    await page.getByRole("button", { name: "Show answer" }).click();
    await expect(page.getByText(answer)).toBeVisible();
    await page.getByRole("button", { name: "Hide answer" }).click();
    await expect(page.getByText(answer)).toHaveCount(0);

    // Clean up the fake question this test created.
    await page.getByRole("button", { name: "Delete question" }).first().click();
    const confirm = page.getByRole("group", { name: "Confirm delete" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Delete question" }).click();
    await expect(page.getByRole("heading", { name: question })).toHaveCount(0, { timeout: 15_000 });
    await expectHealthy(page, problems);
  });
});
