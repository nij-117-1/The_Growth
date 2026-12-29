import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/work/career/choose", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e351");
  });

  test("the page loads, shows its heading and the career tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/choose");
    await expect(page.getByRole("heading", { level: 1, name: "Choose a skill" })).toBeVisible();
    await expect(page.getByText("Nothing is saved.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Career" }).getByRole("link", { name: "Choose a skill" })).toHaveAttribute("aria-current", "page");
    await expectHealthy(page, problems);
  });

  test("first run: no suggestions are shown until the form is submitted", async ({ page }) => {
    await page.goto("/work/career/choose");
    await expect(page.getByRole("button", { name: "Show three to try" })).toBeEnabled();
    await expect(page.getByRole("status")).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("picking an interest shows three ideas, each with a one-week trial", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/choose");
    await page.getByLabel("Computers", { exact: true }).check();
    await page.getByRole("button", { name: "Show three to try" }).click();

    const results = page.getByRole("status");
    await expect(results).toBeVisible();
    await expect(results.getByRole("article")).toHaveCount(3);
    // With Computers, 3 hours and no spending, the best fits are these three, in this order.
    await expect(results.getByRole("heading", { level: 2 })).toHaveText(["Spreadsheets and data", "Computer support", "Web pages"]);
    await expect(results.getByText("Turn a messy list into a clean table with totals and one chart.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("without spending money, costly ideas such as Cooking are never suggested", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByLabel("Making or fixing things", { exact: true }).check();
    await page.getByRole("button", { name: "Show three to try" }).click();

    const results = page.getByRole("status");
    await expect(results.getByRole("article")).toHaveCount(3);
    await expect(results.getByRole("heading", { level: 2, name: "Gardening and grounds work" })).toBeVisible();
    await expect(results.getByRole("heading", { level: 2, name: "Cooking" })).toHaveCount(0);
    await expect(results.getByRole("heading", { level: 2, name: "Sewing and repair" })).toHaveCount(0);
  });

  test("changing an answer clears the old suggestions", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByLabel("People", { exact: true }).check();
    await page.getByRole("button", { name: "Show three to try" }).click();
    await expect(page.getByRole("status")).toBeVisible();

    await page.getByLabel("I can spend a little on materials").check();
    await expect(page.getByRole("status")).toHaveCount(0);
  });

  test("the outside links open in a new tab and the board link goes to the job board", async ({ page }) => {
    await page.goto("/work/career/choose");
    const onet = page.getByRole("link", { name: "O*NET OnLine (US)" });
    await expect(onet).toHaveAttribute("href", "https://www.onetonline.org/");
    await expect(onet).toHaveAttribute("target", "_blank");
    await expect(onet).toHaveAttribute("rel", /noopener/);
    await expect(page.getByRole("link", { name: "National Careers Service (UK)" })).toHaveAttribute("href", "https://nationalcareers.service.gov.uk/");
    await expect(page.getByRole("link", { name: "Add the job to my board" })).toHaveAttribute("href", "/work/career");
  });
});
