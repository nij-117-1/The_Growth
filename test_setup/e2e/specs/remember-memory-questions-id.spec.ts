import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const BANK = "/remember/memory-questions";

/** Matches a question row, whose name starts with the question. Topic-card links are named "Quiz …", so they never match. */
function questionLink(text: string): RegExp {
  return new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
}

/**
 * Questions are saved under the master subject in use. The fake account starts with none, and
 * adding a question is refused until one is chosen, so set one up through the Learn page first.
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
    await dialog.getByLabel("Name", { exact: true }).fill("E2E Fake Recall Basics");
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

/** Adds one hand-written question on the bank page (no model call) and returns its text. */
async function addOwnQuestion(page: Page, tag: string): Promise<{ question: string; answer: string }> {
  const question = `Capital of Ruritania ${tag}?`;
  const answer = `Velmora (${tag})`;
  await page.goto(BANK);
  await page.getByText("Write your own question").click();
  await page.getByLabel("Question", { exact: true }).fill(question);
  await page.getByLabel("Answer", { exact: true }).fill(answer);
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added 1 question" })).toBeVisible();
  return { question, answer };
}

/** Opens the question's detail page from the bank list. */
async function openQuestion(page: Page, question: string): Promise<void> {
  await page.getByRole("link", { name: questionLink(question) }).click();
  await expect(page.getByRole("heading", { name: question, level: 1 })).toBeVisible();
}

test.describe("/remember/memory-questions/[id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e278");
    await ensureMasterSubject(page);
  });

  test("a saved question opens on its own page with its heading and due label", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `page-${Date.now()}`;
    const { question } = await addOwnQuestion(page, tag);
    await openQuestion(page, question);
    await expect(page).toHaveURL(/\/remember\/memory-questions\/[^/]+$/);
    await expect(page.getByText("Not quizzed yet")).toBeVisible();
    await expect(page.getByText("Due now")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the answer stays hidden until Show answer, and Hide answer hides it again", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `reveal-${Date.now()}`;
    const { question, answer } = await addOwnQuestion(page, tag);
    await openQuestion(page, question);

    await expect(page.getByText(answer)).toHaveCount(0);
    await page.getByRole("button", { name: "Show answer" }).click();
    await expect(page.getByText("Answer", { exact: true })).toBeVisible();
    await expect(page.getByText(answer)).toBeVisible();
    // After the answer, the next step is a quiz on this question's topic.
    await expect(page.getByRole("link", { name: "Quiz this topic" })).toHaveAttribute("href", /\/remember\/memory-quiz\?topic=/);

    await page.getByRole("button", { name: "Hide answer" }).click();
    await expect(page.getByText(answer)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("editing the wording saves the new question and keeps the page", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `edit-${Date.now()}`;
    const { question } = await addOwnQuestion(page, tag);
    await openQuestion(page, question);

    await page.getByRole("button", { name: "Edit question" }).click();
    const form = page.getByRole("form", { name: "Edit question" });
    await expect(form).toBeVisible();
    const updated = `Seat of the Ruritanian court ${tag}?`;
    await form.getByLabel("Question", { exact: true }).fill(updated);
    await form.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByRole("heading", { name: updated, level: 1 })).toBeVisible();
    await expect(page.getByText("Not quizzed yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Cancel while editing leaves the question unchanged", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `cancel-${Date.now()}`;
    const { question } = await addOwnQuestion(page, tag);
    await openQuestion(page, question);

    await page.getByRole("button", { name: "Edit question" }).click();
    const form = page.getByRole("form", { name: "Edit question" });
    await form.getByLabel("Question", { exact: true }).fill("Should not be saved");
    await form.getByRole("button", { name: "Cancel" }).click();

    await expect(page.getByRole("heading", { name: question, level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Should not be saved" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("delete asks first; Keep question leaves it, Delete question removes it", async ({ page }) => {
    const problems = watchPage(page);
    const tag = `delete-${Date.now()}`;
    const { question } = await addOwnQuestion(page, tag);
    await openQuestion(page, question);

    await page.getByRole("button", { name: "Delete question" }).click();
    const confirm = page.getByRole("group", { name: "Confirm delete" });
    await expect(confirm).toContainText("This cannot be undone.");
    await confirm.getByRole("button", { name: "Keep question" }).click();
    await expect(page.getByRole("heading", { name: question, level: 1 })).toBeVisible();

    await page.getByRole("button", { name: "Delete question" }).click();
    await page.getByRole("group", { name: "Confirm delete" }).getByRole("button", { name: "Delete question" }).click();
    await expect(page).toHaveURL(/\/remember\/memory-questions\/?$/);
    await expect(page.getByRole("link", { name: questionLink(question) })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an unknown question id shows Question not found with a way back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(`${BANK}/does-not-exist-e2e`);
    await expect(page.getByText("Question not found")).toBeVisible();
    await page.getByRole("link", { name: "All questions" }).click();
    await expect(page).toHaveURL(/\/remember\/memory-questions\/?$/);
    await expectHealthy(page, problems);
  });
});
