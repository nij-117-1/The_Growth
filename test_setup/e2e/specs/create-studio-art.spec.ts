import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create/studio/art", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e068");
  });

  test("the page loads and shows the art studio heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    await expect(page.getByRole("heading", { level: 1, name: "Drawing and art" })).toBeVisible();
    await expect(page.getByText("AI-made tasks and feedback can be wrong.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the art tools are listed and the common tools link to art tasks", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/art");
    await expect(page.getByRole("heading", { level: 2, name: "Drawing and art tools" })).toBeVisible();
    const tools = page.getByRole("region", { name: "Drawing and art tools" });
    await expect(tools.getByRole("link", { name: /^Colour trainer/ })).toHaveAttribute("href", "/create/studio/colour-trainer");
    await expect(tools.getByRole("link", { name: /^Figure drawing timer/ })).toHaveAttribute("href", "/create/studio/figure-timer");
    await expect(page.getByRole("link", { name: /^Get feedback/ })).toHaveAttribute("href", "/gym/x/studio-art-feedback");
    await expectHealthy(page, problems);
  });

  test("colour trainer: match mode checks a colour and shows a score", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await expect(page.getByRole("heading", { level: 1, name: "Colour trainer" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Check my match" })).toBeEnabled();
    await page.getByRole("button", { name: "Check my match" }).click();
    await expect(page.getByRole("status").filter({ hasText: "out of 100" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next colour" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("colour trainer: find-the-opposite mode answers a round", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await page.getByText("Find the opposite", { exact: true }).click();
    const answers = page.getByRole("group", { name: "Your answer" });
    await expect(answers.getByRole("button")).toHaveCount(4);
    await answers.getByRole("button").first().click();
    await expect(page.getByRole("status").filter({ hasText: /^(Yes|Not quite):/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next colour" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("figure drawing timer: set up a short session, start and stop it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio/figure-timer");
    await expect(page.getByRole("heading", { level: 1, name: "Figure drawing timer" })).toBeVisible();
    await page.getByRole("group", { name: "Time for each pose" }).getByText("30 sec", { exact: true }).click();
    await page.getByRole("group", { name: "Number of poses" }).getByText("5", { exact: true }).click();
    await page.getByRole("button", { name: "Start drawing" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Pose 1 of 5" })).toBeVisible();
    await expect(page.getByRole("timer", { name: "Time left" })).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("status").filter({ hasText: "(paused)" })).toBeVisible();
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("button", { name: "Start drawing" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("colour trainer shows a progress note in one of its known states", async ({ page }) => {
    // The account keeps results between runs, so this checks the note is one of its states, not a first run.
    const problems = watchPage(page);
    await page.goto("/create/studio/colour-trainer");
    await expect(
      page.getByText(/Try one to set your starting point\.|Nothing yet this week\. The week before: \d+%\.|Last 7 days: \d+%\.|Your earlier results could not be loaded\./),
    ).toBeVisible();
    await expectHealthy(page, problems);
  });
});
