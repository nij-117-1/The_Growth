import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/feel/pause (Pause and Reframe: breathe first, then look at the moment again).
// Source: webui/src/features/gym/feel/components/Breathing.tsx.
// Saves a fake "breathe" rating only. Nothing here calls an AI model.
// The breathing timer is driven by Playwright's fake clock, so no real waiting is needed.

test.describe("/personal/feel/pause", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e251");
  });

  test("the page loads with its heading, duration choice and start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/pause");
    await expect(page.getByRole("heading", { level: 1, name: "Pause and Reframe" })).toBeVisible();
    await expect(page.getByText("Breathe first. Then look at the moment again.")).toBeVisible();
    await expect(page.getByRole("group", { name: "How long" })).toBeVisible();
    await expect(page.getByLabel("1 min")).toBeChecked();
    await expect(page.getByLabel("2 min")).not.toBeChecked();
    await expect(page.getByRole("button", { name: "Start breathing" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "Skip to reframing" })).toHaveAttribute("href", "/gym/x/feel-reframe");
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByText("This is practice, not therapy.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("start, breathe phases and stop work", async ({ page }) => {
    await page.clock.install();
    const problems = watchPage(page);
    await page.goto("/personal/feel/pause");
    await expect(page.getByRole("status").filter({ hasText: "Ready" })).toBeVisible();

    await page.getByRole("button", { name: "Start breathing" }).click();
    await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();
    await expect(page.getByRole("group", { name: "How long" })).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Breathe in" })).toBeVisible();
    await expect(page.getByText("4 seconds of this breath · 60 seconds left in the pause")).toBeVisible();

    await page.clock.runFor(5_000);
    await expect(page.getByRole("status").filter({ hasText: "Breathe out" })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Time in this pause" })).toHaveAttribute("aria-valuenow", "5");

    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("button", { name: "Start breathing" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Ready" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a finished 1 minute session asks how you feel and saves the rating", async ({ page }) => {
    await page.clock.install();
    const problems = watchPage(page);
    await page.goto("/personal/feel/pause");
    await page.getByRole("button", { name: "Start breathing" }).click();
    await page.clock.runFor(60_000);

    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeVisible();
    await expect(page.getByRole("group", { name: "How do you feel now?" })).toBeVisible();
    await expect(page.getByLabel("Better")).toBeEnabled();
    await expect(page.getByLabel("Same")).toBeEnabled();
    await expect(page.getByLabel("Worse")).toBeEnabled();

    await page.getByText("Better", { exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your record" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Breathe again" })).toBeVisible();
    await expect(page.getByRole("link", { name: "See it another way" })).toBeVisible();
    await expect(page.getByRole("link", { name: "See what helps me" })).toHaveAttribute("href", "/personal/feel/patterns");
    await expectHealthy(page, problems);
  });

  test("strength before and after is saved and shows in your pauses", async ({ page }) => {
    await page.clock.install();
    await page.goto("/personal/feel/pause");
    await page.getByText("Strong", { exact: true }).first().click();
    await page.getByRole("button", { name: "Start breathing" }).click();
    await page.clock.runFor(60_000);
    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeVisible();
    await page.clock.resume();
    await page.getByText("Mild", { exact: true }).click();
    await page.getByText("Better", { exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your record: Strong to Mild, better." })).toBeVisible();

    await page.goto("/personal/feel/pause");
    await expect(page.getByRole("heading", { name: "Your pauses" })).toBeVisible();
    await expect(page.getByText(/Strong to Mild, better/).first()).toBeVisible();
  });

  test("a failed save keeps the answers and offers a retry", async ({ page }) => {
    await page.clock.install();
    let failNext = true;
    await page.route("**/*", async (route) => {
      const request = route.request();
      if (failNext && request.headers()["next-action"] && (request.postData() ?? "").includes('"change"')) {
        failNext = false;
        return route.fulfill({ status: 500, contentType: "text/plain", body: "simulated failure" });
      }
      return route.continue();
    });
    await page.goto("/personal/feel/pause");
    await page.getByRole("button", { name: "Start breathing" }).click();
    await page.clock.runFor(60_000);
    await expect(page.getByRole("status").filter({ hasText: "Done" })).toBeVisible();
    await page.clock.resume();
    await page.getByText("Worse", { exact: true }).click();
    await expect(page.getByText("Could not save. Your answers are kept. Try again.")).toBeVisible();
    await expect(page.getByLabel("Worse")).toBeChecked();
    await page.getByRole("button", { name: "Try saving again" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your record: Worse." })).toBeVisible();
  });

  test("the 2 minute choice counts down to 120 seconds", async ({ page }) => {
    await page.clock.install();
    await page.goto("/personal/feel/pause");
    await page.getByText("2 min", { exact: true }).click();
    await expect(page.getByLabel("2 min")).toBeChecked();
    await page.getByRole("button", { name: "Start breathing" }).click();
    await expect(page.getByText("4 seconds of this breath · 120 seconds left in the pause")).toBeVisible();
    await page.clock.runFor(1_000);
    await expect(page.getByText("3 seconds of this breath · 119 seconds left in the pause")).toBeVisible();
    await page.getByRole("button", { name: "Stop" }).click();
  });

  test("the help panel lists helplines and is closed until opened", async ({ page }) => {
    await page.goto("/personal/feel/pause");
    const help = page.locator("details").filter({ hasText: "I need help now" });
    await expect(help).not.toHaveAttribute("open", "");
    await help.getByText("I need help now").click();
    await expect(help.getByRole("link", { name: /Another country/ })).toBeVisible();
  });
});
