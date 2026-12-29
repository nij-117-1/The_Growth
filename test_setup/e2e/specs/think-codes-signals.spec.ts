import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/codes/signals", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e316");
  });

  test("the page loads and shows its heading and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await expect(page.getByRole("heading", { name: "Signal Desk", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Codebreaker", exact: true })).toHaveAttribute("href", "/think/codes");
    await expect(page.getByText("No AI is used on this page.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("before a set starts, the example and the level picker are shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await expect(page.getByText("Meeting moved to Thursday, same room.")).toBeVisible();
    await expect(page.getByText("WKH GRRU LV RSHQ")).toBeVisible();
    const level = page.getByLabel("Level");
    await expect(level).toBeVisible();
    await expect(level.locator("option")).toHaveCount(3);
    await expect(level.locator("option").nth(0)).toHaveText("1. Concealment");
    await expect(level.locator("option").nth(1)).toHaveText("2. Letter substitution");
    await expect(level.locator("option").nth(2)).toHaveText("3. Symbol systems");
    await expect(page.getByRole("button", { name: "New set of 8", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new set shows eight messages and lets the user judge them one by one", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await page.getByRole("button", { name: "New set of 8", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Message 1 of 8", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /#\d/ })).toHaveCount(8);
    await expect(page.getByRole("status").filter({ hasText: "0 of 8 judged" })).toBeVisible();

    const mark = page.getByRole("button", { name: "Mark the set", exact: true });
    await expect(mark).toBeDisabled();

    await page.getByRole("button", { name: "Clean", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "1 of 8 judged" })).toBeVisible();
    await expect(page.getByRole("button", { name: /#1 .*clean/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Message 2 of 8", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Coded", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "2 of 8 judged" })).toBeVisible();
    await expect(page.getByRole("button", { name: /#2 .*coded/ })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("judging all eight and marking the set shows a score with per-message review", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await page.getByRole("button", { name: "New set of 8", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Message 1 of 8", exact: true })).toBeVisible();

    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Clean", exact: true }).click();
    }
    await expect(page.getByRole("status").filter({ hasText: "8 of 8 judged" })).toBeVisible();
    await page.getByRole("button", { name: "Mark the set", exact: true }).click();

    // The score line is an <h2 role="status">, so it is found by its status role, not as a heading.
    await expect(page.getByRole("status").filter({ hasText: /^\d+ of 8 judged correctly$/ })).toBeVisible();
    await expect(page.getByText(/^Caught \d+, missed \d+, false alarms \d+\.$/)).toBeVisible();
    await expect(page.locator("summary").filter({ hasText: /^#\d+ was (clean|coded): you were (right|wrong)$/ })).toHaveCount(8);
    await expect(page.getByRole("button", { name: "New set of 8", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("after a marked set, the shared record section is shown", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await page.getByRole("button", { name: "New set of 8", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Message 1 of 8", exact: true })).toBeVisible();
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: "Coded", exact: true }).click();
    }
    await page.getByRole("button", { name: "Mark the set", exact: true }).click();
    await expect(page.getByRole("heading", { name: /^Your record over (\d+|200 or more) sets?$/ })).toBeVisible();
    await expect(page.getByText(/Coded messages caught: .*Clean messages wrongly flagged: /)).toBeVisible();
    await expect(page.getByText("This record is not tied to a skill.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
