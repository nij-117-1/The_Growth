import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route /gym/x/studio-art-master (gym/x/[id]) is the "Study a master: Drawing and art" exercise.
// It is not private, so "Get AI feedback" and "New AI task" call an AI model: they are only checked
// for visibility and state, never clicked. "Another task" and "Save only" do not call a model.
const ROUTE = "/gym/x/studio-art-master";
const FAKE_NOTE = "E2E fake note: I noticed strong light on one side. I will borrow the hard edge.";

test.describe("/gym/x/studio-art-master", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e126");
  });

  test("the page loads with its title, blurb, task, back link and empty history", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { level: 1, name: "Study a master: Drawing and art" })).toBeVisible();
    await expect(page.getByText(/Look closely at great work and borrow one idea\. About 15 minutes\./)).toBeVisible();
    const task = page.getByRole("region", { name: "Your task" });
    await expect(task).toBeVisible();
    await expect(task.locator("p").first()).toContainText("Study Leonardo da Vinci.");
    await expect(page.getByRole("link", { name: "← Drawing and art" })).toHaveAttribute("href", "/create/studio/art");
    await expect(page.getByText("Nothing saved yet. Your first attempt will appear here.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Another task swaps the task to a different master without calling a model", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const task = page.getByRole("region", { name: "Your task" }).locator("p").first();
    await expect(task).toContainText("Leonardo da Vinci");
    await page.getByRole("button", { name: "Another task" }).click();
    await expect(task).toContainText("Study Katsushika Hokusai.");
    await expectHealthy(page, problems);
  });

  test("the attempt box, the optional photo input and the AI controls are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("textbox", { name: "Your attempt" })).toHaveAttribute("placeholder", "What did you notice? What will you borrow?");
    await expect(page.getByLabel(/Photo of your work \(optional\)/)).toBeVisible();
    await expect(page.getByRole("button", { name: "New AI task" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save only" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("Save only stores a fake attempt that shows in past attempts, then it can be deleted", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    const save = page.getByRole("button", { name: "Save only" });

    await attempt.fill(FAKE_NOTE);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved.");

    const entry = page.locator("aside details").filter({ hasText: "E2E fake note" }).first();
    await expect(entry).toBeVisible();
    await entry.locator("summary").click();
    await entry.getByRole("button", { name: "Delete" }).click();
    await entry.getByRole("button", { name: /^Tap again to delete/ }).click();
    await expect(page.locator("aside details").filter({ hasText: "E2E fake note" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Get AI feedback button stays disabled while the attempt is empty", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    const attempt = page.getByRole("textbox", { name: "Your attempt" });
    await attempt.fill("");
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeDisabled();
    await attempt.fill(FAKE_NOTE);
    await expect(page.getByRole("button", { name: "Get AI feedback" })).toBeEnabled();
    await expectHealthy(page, problems);
  });
});
