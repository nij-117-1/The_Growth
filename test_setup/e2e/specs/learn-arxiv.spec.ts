import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/arxiv", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e167");
  });

  test("the page loads and shows its heading, form and empty state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/arxiv");
    await expect(page.getByRole("heading", { name: "arXiv Papers", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Interest", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Suggest papers" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Suggest papers" })).toBeEnabled();
    await expect(page.getByText("No papers yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example chip fills in the interest field", async ({ page }) => {
    await page.goto("/learn/arxiv");
    await page.getByRole("button", { name: "Diffusion models", exact: true }).click();
    await expect(page.getByLabel("Interest", { exact: true })).toHaveValue("Diffusion models");
  });

  test("the order options switch between Most relevant and Newest first", async ({ page }) => {
    await page.goto("/learn/arxiv");
    const relevant = page.getByRole("button", { name: /Most relevant/ });
    const newest = page.getByRole("button", { name: /Newest first/ });
    await expect(relevant).toHaveAttribute("aria-pressed", "true");
    await expect(newest).toHaveAttribute("aria-pressed", "false");

    await newest.click();
    await expect(newest).toHaveAttribute("aria-pressed", "true");
    await expect(relevant).toHaveAttribute("aria-pressed", "false");
  });

  test("a too-short interest shows a validation message and is not searched", async ({ page }) => {
    await page.goto("/learn/arxiv");
    await page.getByLabel("Interest", { exact: true }).fill("ab");
    await page.getByRole("button", { name: "Suggest papers" }).click();
    await expect(page.getByText("Describe what you want to read about (at least 3 characters)")).toBeVisible();
    await expect(page.getByText("No papers yet")).toBeVisible();
  });

  test("the Already have a paper form rejects text that is not an arXiv id", async ({ page }) => {
    await page.goto("/learn/arxiv");
    await page.getByLabel("Already have a paper?").fill("not a paper");
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Paste an arXiv id" })).toBeVisible();
  });

  test("the Already have a paper form opens a paper from its arXiv id", async ({ page }) => {
    await page.goto("/learn/arxiv");
    await page.getByLabel("Already have a paper?").fill("1706.03762");
    await page.getByRole("button", { name: "Open", exact: true }).click();
    await expect(page).toHaveURL(/\/learn\/arxiv\/paper\/1706\.03762/, { timeout: 20_000 });
  });
});
