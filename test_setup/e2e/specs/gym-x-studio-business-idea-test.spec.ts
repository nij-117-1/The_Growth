import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/gym/x/studio-business-idea-test";
const TITLE = "Idea tester";
const ATTEMPT = "Idea: a tool library for my street. Riskiest assumption: neighbours will lend tools. Test: ask five neighbours this week.";
const MARK = "Idea: a tool library";

/** Deletes every saved entry of this spec's own fake attempt (two taps each). */
async function deleteOwnAttempts(page: Page, past: Locator): Promise<void> {
  const own = past.locator("details", { hasText: MARK });
  for (let i = 0; i < 10 && (await own.count()) > 0; i++) {
    const before = await own.count();
    await own.first().locator("summary").click();
    await own.first().getByRole("button", { name: /^Delete$/ }).click();
    await own.first().getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(own).toHaveCount(before - 1, { timeout: 10_000 });
  }
  await expect(own).toHaveCount(0);
}

test.describe("/gym/x/studio-business-idea-test", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e131");
  });

  test("the page loads and shows its heading, task and attempt box", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your task" })).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the back link returns to the Business studio", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByRole("navigation", { name: "Back" }).getByRole("link")).toHaveAttribute("href", /\/create\/studio\/business/);
  });

  test("another task swaps the task text", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    const before = await task.textContent();
    await page.getByRole("button", { name: "Another task" }).click();
    await expect.poll(async () => task.textContent()).not.toBe(before);
  });

  test("the AI buttons are visible but not used", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByRole("button", { name: "New AI task" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill("check only");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
  });

  test("past attempts shows the empty message when nothing is saved", async ({ page }) => {
    await page.goto(ROUTE);
    await page.waitForLoadState("networkidle");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await deleteOwnAttempts(page, past);
    await expect(past.getByRole("heading", { name: "Past attempts" })).toBeVisible();
    await expect(past.locator("details")).toHaveCount(0);
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
  });

  test("save only keeps the attempt, lists it, and can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.waitForLoadState("networkidle");
    const past = page.getByRole("complementary", { name: "Past attempts" });
    await deleteOwnAttempts(page, past);

    await page.getByLabel("Your attempt").fill(ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByText("Saved.", { exact: true })).toBeAttached();
    await expect(past.locator("details", { hasText: MARK })).toHaveCount(1);
    await expect(page.getByRole("region", { name: "Feedback" })).toHaveCount(0);

    await deleteOwnAttempts(page, past);
    await expect(past.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
