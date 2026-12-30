import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Route: /personal/feel/wait (Wait ten minutes: park an urge or angry reply for 10 minutes, then decide).
// Source: webui/src/features/gym/feel/components/WaitTen.tsx.
// Nothing is saved except a "wait" drill action when a choice is picked. No AI model is called.
// The 10 minute countdown is driven by Playwright's fake clock, so no real waiting is needed.

test.describe("/personal/feel/wait", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e253");
  });

  test("the page loads with its heading, text box and park button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await expect(page.getByRole("heading", { level: 1, name: "Wait ten minutes" })).toBeVisible();
    await expect(page.getByText("For an angry reply or an urge. Park it, wait, then decide.")).toBeVisible();
    await expect(page.getByLabel("What do you want to say or do?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Park it for 10 minutes" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expect(page.getByText("This is practice, not therapy.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state has no timer and no choices until something is parked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await expect(page.getByRole("button", { name: "Park it for 10 minutes" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop waiting" })).toHaveCount(0);
    await expect(page.getByText("Ten minutes are up. What now?")).toHaveCount(0);
    await expect(page.getByRole("alert").filter({ hasText: "You matter" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("parking a fake reply starts the 10 minute countdown, and it can be stopped", async ({ page }) => {
    await page.clock.install();
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await page.getByLabel("What do you want to say or do?").fill("Fake reply: I will tell Sam the bill was late again.");
    await page.getByRole("button", { name: "Park it for 10 minutes" }).click();

    await expect(page.getByText("10:00", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Park it for 10 minutes" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start 2-minute timer" })).toBeVisible();

    await page.clock.runFor(1_000);
    await expect(page.getByText("9:59", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Stop waiting" }).click();
    await expect(page.getByRole("button", { name: "Park it for 10 minutes" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop waiting" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("after ten minutes the three choices appear and picking one shows its message", async ({ page }) => {
    await page.clock.install();
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await page.getByLabel("What do you want to say or do?").fill("Fake urge: buy something I do not need.");
    await page.getByRole("button", { name: "Park it for 10 minutes" }).click();
    await page.clock.runFor(600_000);

    await expect(page.getByRole("group", { name: "Ten minutes are up. What now?" })).toBeVisible();
    await expect(page.getByLabel("Do it calmly")).toBeEnabled();
    await expect(page.getByLabel("Change it")).toBeEnabled();
    await expect(page.getByLabel("Let it go")).toBeEnabled();

    await page.locator("label").filter({ hasText: "Let it go" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Let it go. That was a choice, not a loss." })).toBeVisible();
    await expect(page.getByLabel("Do it calmly")).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("a parked wait survives a reload in this tab, and stopping brings the words back", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await page.getByLabel("What do you want to say or do?").fill("Fake urge: send the long message now.");
    await page.getByRole("button", { name: "Park it for 10 minutes" }).click();
    await expect(page.getByText("You parked")).toBeVisible();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Fake urge: send the long message now.")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Time left" })).toBeVisible();

    await page.getByRole("button", { name: "Stop waiting" }).click();
    await expect(page.getByLabel("What do you want to say or do?")).toHaveValue("Fake urge: send the long message now.");

    await page.getByRole("button", { name: "Park it for 10 minutes" }).click();
    await page.getByRole("button", { name: "Stop waiting" }).waitFor();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("You parked")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a worrying phrase shows the safety note with helplines", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/feel/wait");
    await page.getByLabel("What do you want to say or do?").fill("I am afraid for my safety after this argument.");
    const alert = page.getByRole("alert").filter({ hasText: "You matter" });
    await expect(alert).toBeVisible();
    await expect(alert.getByText("You matter, and you don't have to handle this alone.")).toBeVisible();
    await expect(alert.getByRole("link", { name: /Another country/ })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
