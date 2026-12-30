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

  test("first run: three ideas show at once, with an example, and there is no button to press", async ({ page }) => {
    await page.goto("/work/career/choose");
    const ideas = page.getByRole("region", { name: "Three to try" });
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveCount(3);
    await expect(page.getByText("Tick what you enjoy and these change to match.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Show three to try" })).toHaveCount(0);
  });

  test("picking an interest updates the three ideas, each with a one-week trial", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/career/choose");
    await page.getByLabel("Computers", { exact: true }).check();

    const ideas = page.getByRole("region", { name: "Three to try" });
    // With Computers, 3 hours and no spending, the best fits are these three, in this order.
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveText(["Spreadsheets and data", "Computer support", "Web pages"]);
    await expect(ideas.getByText("Turn a messy list into a clean table with totals and one chart.")).toBeVisible();
    await expect(ideas.getByRole("list", { name: "Why this one" }).first()).toContainText("You picked Computers");
    await expectHealthy(page, problems);
  });

  test("without spending money, costly ideas such as Cooking are never suggested", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByLabel("Making or fixing things", { exact: true }).check();

    const ideas = page.getByRole("region", { name: "Three to try" });
    await expect(ideas.getByRole("heading", { level: 3, name: "Gardening and grounds work" })).toBeVisible();
    await expect(ideas.getByRole("heading", { level: 3, name: "Cooking" })).toHaveCount(0);
    await expect(ideas.getByRole("heading", { level: 3, name: "Sewing and repair" })).toHaveCount(0);
  });

  test("changing an answer updates the ideas in place", async ({ page }) => {
    await page.goto("/work/career/choose");
    const ideas = page.getByRole("region", { name: "Three to try" });
    await page.getByLabel("People", { exact: true }).check();
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveText(["Customer service", "Selling", "Teaching or tutoring"]);

    await page.getByLabel("I can spend a little on materials").check();
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveCount(3);
  });

  test("Not this one swaps an idea for the next best, and can be undone", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByLabel("People", { exact: true }).check();
    const ideas = page.getByRole("region", { name: "Three to try" });

    await ideas.getByRole("button", { name: "Not this one: Customer service" }).click();
    await expect(ideas.getByRole("heading", { level: 3, name: "Customer service" })).toHaveCount(0);
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveCount(3);

    await page.getByRole("button", { name: "Show the 1 set aside again" }).click();
    await expect(ideas.getByRole("heading", { level: 3 })).toHaveText(["Customer service", "Selling", "Teaching or tutoring"]);
  });

  test("Start over clears the answers and the set-aside ideas", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByLabel("People", { exact: true }).check();
    await page.getByRole("button", { name: "Not this one: Customer service" }).click();

    await page.getByRole("button", { name: "Start over" }).click();
    await expect(page.getByLabel("People", { exact: true })).not.toBeChecked();
    await expect(page.getByText("Tick what you enjoy and these change to match.")).toBeVisible();
  });

  test("the outside links open in a new tab, and the job board link goes to the job board", async ({ page }) => {
    await page.goto("/work/career/choose");
    await page.getByText("Check demand and pay where you live").click();
    const onet = page.getByRole("link", { name: "O*NET OnLine (US)" });
    await expect(onet).toHaveAttribute("href", "https://www.onetonline.org/");
    await expect(onet).toHaveAttribute("target", "_blank");
    await expect(onet).toHaveAttribute("rel", /noopener/);
    await expect(page.getByRole("link", { name: "National Careers Service (UK)" })).toHaveAttribute("href", "https://nationalcareers.service.gov.uk/");
    await expect(page.getByRole("link", { name: "Open the job board" })).toHaveAttribute("href", "/work/career");
  });
});
