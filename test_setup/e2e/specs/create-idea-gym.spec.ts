import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. The first starter question is the placeholder; "Another question" cycles locally, with no AI.
const SECOND_STARTER = "How could a long wait in a queue become enjoyable?";

test.describe("/create/idea-gym", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e061");
  });

  test("the page loads and shows its heading and setup controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await expect(page.getByRole("heading", { name: "Idea Gym", level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link", { name: "← Creative Exercises" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Your question/ })).toBeVisible();
    for (const label of ["1 min", "3 min", "5 min", "No timer"]) {
      await expect(page.getByLabel(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole("button", { name: "Start", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("AI question button is shown and enabled, but not clicked (it calls a model)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await expect(page.getByRole("button", { name: "New question with AI" })).toBeEnabled();
    await expect(page.getByText(/sends your current question to your AI model/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another question swaps the question locally", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    // The page reads saved rounds on the server first; wait for the client to be ready before clicking.
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Another question" }).click();
    await expect(page.getByRole("textbox", { name: /Your question/ })).toHaveValue(SECOND_STARTER);
    await expectHealthy(page, problems);
  });

  test("an empty list shows the hint, and Pick my best is disabled", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await page.getByLabel("No timer", { exact: true }).check();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByText("0 ideas")).toBeVisible();
    await expect(page.getByText(/Your ideas appear here/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Pick my best" })).toBeDisabled();
    await expect(page.getByRole("complementary", { name: "If you run dry" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("list ideas, remove one with undo, pick the best, and save without AI", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await page.getByLabel("No timer", { exact: true }).check();
    await page.getByRole("button", { name: "Start", exact: true }).click();

    const input = page.getByRole("textbox", { name: "New idea" });
    await input.fill("A bench that doubles as a bookshelf");
    await input.press("Enter");
    await input.fill("Jar lid as a plant pot");
    await input.press("Enter");
    await expect(page.getByText("2 ideas")).toBeVisible();
    const list = page.getByRole("list", { name: "Your ideas" });
    await expect(list.getByText("Jar lid as a plant pot")).toBeVisible();

    await page.getByRole("button", { name: "Remove Jar lid as a plant pot" }).click();
    await expect(page.getByText("1 idea", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByText("2 ideas")).toBeVisible();

    await page.getByRole("button", { name: "Pick my best" }).click();
    await page.getByLabel("Jar lid as a plant pot", { exact: true }).check();
    await expect(page.getByText("Choose one idea to continue.")).toHaveCount(0);

    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByText("Saved to your work.")).toBeVisible();

    await page.getByRole("button", { name: "Add to Try it this week" }).click();
    await expect(page.getByRole("button", { name: "Added to Try it this week" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the past rounds panel offers an example question that fills the box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await expect(page.getByRole("heading", { name: "Your past rounds" })).toBeVisible();
    // Empty history offers the example; saved rounds offer "Use this question again" instead.
    const example = page.getByRole("button", { name: "Use an example question" });
    const reuse = page.getByRole("button", { name: "Use this question again" }).first();
    await expect(example.or(reuse)).toBeVisible();
    await example.or(reuse).click();
    await expect(page.getByRole("textbox", { name: /Your question/ })).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("the empty list example fills the idea box without adding an idea", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await page.getByLabel("No timer", { exact: true }).check();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Use this example" }).click();
    await expect(page.getByRole("textbox", { name: "New idea" })).toHaveValue("A bench that doubles as a bookshelf");
    await expect(page.getByText("0 ideas")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a timer starts a countdown on the list screen", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/idea-gym");
    await page.getByLabel("1 min", { exact: true }).check();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByRole("timer", { name: "Time left" })).toHaveText(/^(1:00|0:\d\d)$/);
    await expectHealthy(page, problems);
  });
});
