import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Real situations. Only the setup screens are exercised: picking a situation, the pack choice,
 * and "Start practice". Send, Finish and Get feedback call an AI model, so they are never clicked.
 */
test.describe("/communicate/real-situations", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e058");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await expect(page.getByRole("heading", { name: "Real situations", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the field choice swaps the list of situations", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await expect(page.getByRole("heading", { name: "Pick a moment to practise" })).toBeVisible({ timeout: 20_000 });

    await page.getByText("Medicine and health care", { exact: true }).click();
    await expect(page.getByRole("button", { name: /^Taking a patient history/ })).toBeVisible();

    await page.getByText("Sport and fitness", { exact: true }).click();
    await expect(page.getByRole("button", { name: /^Race-day nerves/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Taking a patient history/ })).toHaveCount(0);

    await page.getByText("Any other field", { exact: true }).click();
    await expect(page.getByRole("button", { name: /^Job interview/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("teams and leading situations and the own-situation option are listed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await expect(page.getByRole("heading", { name: "Teams and leading" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: /^Group: split the work/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Leading: delegate a task/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Describe your own situation/ })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a chosen situation shows its brief, and Start practice shows the AI's opening line", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await page.getByText("Any other field", { exact: true }).click();
    await page.getByRole("button", { name: /^Job interview/ }).click();

    await expect(page.getByRole("heading", { name: "Job interview", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("The job or course (optional)")).toBeVisible();
    await page.getByRole("button", { name: "Start practice" }).click();

    await expect(page.getByRole("list", { name: "Conversation" })).toBeVisible();
    await expect(page.getByText("Thanks for coming in. Tell me a bit about yourself", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("describing your own situation needs who and what, then starts", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await page.getByRole("button", { name: /^Describe your own situation/ }).click();

    await expect(page.getByRole("heading", { name: "Your own situation", exact: true })).toBeVisible({ timeout: 20_000 });
    const start = page.getByRole("button", { name: "Start practice" });
    await expect(start).toBeDisabled();

    await page.getByLabel("Who are you talking to?").fill("My invented team lead");
    await expect(start).toBeDisabled();
    await page.getByLabel("What is happening, and what do you want?").fill("I want to ask for a day off next week.");
    await expect(start).toBeEnabled();
    await start.click();

    await expect(page.getByRole("textbox", { name: "Your opening words" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("saved feedback shows its empty state for a new account", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/real-situations");
    await expect(page.getByRole("heading", { name: "Your saved feedback" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("No saved feedback yet", { exact: true })).toBeVisible();
    await expect(page.getByText("Finish a practice and its feedback is saved here", { exact: false })).toBeVisible();
    await expect(page.getByText("Where you left off", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
