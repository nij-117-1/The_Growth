import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route is /gym/x/studio-[studio]-drill. Studio "art" (Drawing and art) has a drill exercise.
const ROUTE = "/gym/x/studio-art-drill";
const FIRST_TASK = "Fill a page with straight lines and ellipses, drawn from the shoulder.";
const SECOND_TASK = "Draw one mug from five angles.";
const ATTEMPT = "Fake practice note: my ellipses wobbled less on the third page.";

test.describe("/gym/x/studio-[studio]-drill", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e123");
  });

  test("the page loads and shows the drill heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Daily drill: Drawing and art" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Drawing and art" })).toHaveAttribute("href", "/create/studio/art");
    await expectHealthy(page, problems);
  });

  test("shows the first ready-made drill task and cycles to the next with Another task", async ({ page }) => {
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toContainText(FIRST_TASK);
    await task.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText(SECOND_TASK);
  });

  test("the attempt box has a photo input, and submit buttons stay off until there is text", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByLabel(/Photo of your work/)).toBeVisible();
    await expect(page.getByLabel("Your attempt")).toBeVisible();
    // Model-backed button is checked for state only and never clicked.
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await page.getByLabel("Your attempt").fill(ATTEMPT);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeEnabled();
  });

  test("Save only stores the attempt and lists it under Past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await page.getByLabel("Your attempt").fill(ATTEMPT);
    await page.getByRole("button", { name: "Save only" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved.");
    const history = page.getByRole("complementary", { name: "Past attempts" });
    const entry = history.locator("details").filter({ hasText: ATTEMPT.slice(0, 40) }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await expect(entry).toContainText(ATTEMPT);
    // Two taps: first arms the delete, second deletes. Keeps the fake account tidy.
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /Tap again to delete/ }).click();
    await expect(entry).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("an unknown studio id shows the not-found page", async ({ page }) => {
    await page.goto("/gym/x/studio-nosuchstudio-drill");
    await expect(page.getByRole("heading", { name: /not found|404/i }).first()).toBeVisible();
  });
});
