import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// 1706.03762 is a public arXiv paper; only its public metadata is shown. No model is called:
// the chat "Ask" button and starter questions are checked for state but never clicked.
const PAPER_ID = "1706.03762";
const ROUTE = `/learn/arxiv/paper/${PAPER_ID}`;

async function openPaper(page: Page): Promise<void> {
  await page.goto(ROUTE);
  await expect(page.getByRole("heading", { name: "Abstract", exact: true })).toBeVisible({ timeout: 30_000 });
}

test.describe("/learn/arxiv/paper/[...id]", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e168");
  });

  test("the paper loads with its title, metadata and abstract", async ({ page }) => {
    const problems = watchPage(page);
    await openPaper(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(`${PAPER_ID} ·`)).toBeVisible();
    await expect(page.getByRole("link", { name: /Open on arXiv/ })).toHaveAttribute("href", /arxiv\.org\/abs\//);
    await expect(page.getByRole("link", { name: "Open PDF" })).toHaveAttribute("href", /arxiv\.org\/pdf\//);
    await expectHealthy(page, problems);
  });

  test("the chat panel shows starter questions and a disabled Ask button until a question is typed", async ({ page }) => {
    const problems = watchPage(page);
    await openPaper(page);
    await expect(page.getByRole("heading", { name: "Ask about this paper" })).toBeAttached();
    const starters = page.getByRole("group", { name: "Starter questions" });
    await expect(starters.getByRole("button").first()).toBeVisible();
    await expect(starters.getByRole("button").first()).toBeEnabled();
    const question = page.getByLabel("Your question");
    await expect(question).toBeVisible();
    await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeDisabled();
    await question.fill("   ");
    await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("on a phone, the Paper and Chat switch shows one panel at a time", async ({ page }) => {
    const problems = watchPage(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openPaper(page);
    const switcher = page.getByRole("group", { name: "Show paper or chat" });
    await expect(switcher.getByRole("button", { name: "Paper" })).toHaveAttribute("aria-pressed", "true");
    await switcher.getByRole("button", { name: "Chat" }).click();
    await expect(switcher.getByRole("button", { name: "Chat" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Your question")).toBeVisible();
    await switcher.getByRole("button", { name: "Paper" }).click();
    await expect(page.getByRole("heading", { name: "Abstract", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a text that is not an arXiv id shows a plain error and keeps the page", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/arxiv/paper/not-a-paper-id!!");
    await expect(page.getByRole("alert").filter({ hasText: "That is not an arXiv id" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to suggestions" })).toHaveAttribute("href", "/learn/arxiv");
    await expectHealthy(page, problems);
  });

  test("a well-formed id that arXiv does not have says so", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/arxiv/paper/9999.99999");
    await expect(page.getByText("arXiv does not have a paper with that id.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: "Back to suggestions" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
