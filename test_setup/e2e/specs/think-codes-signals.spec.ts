import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const judged = (page: Page, count: number) => page.getByRole("status").filter({ hasText: `${count} of 8 judged` });

async function startSet(page: Page) {
  await page.goto("/think/codes/signals");
  await page.getByRole("button", { name: "New set of 8", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Message 1 of 8", exact: true })).toBeVisible();
}

async function judgeAll(page: Page, verdict: "Clean" | "Coded") {
  for (let i = 1; i <= 8; i++) {
    await page.getByRole("button", { name: verdict, exact: true }).click();
    await expect(judged(page, i)).toBeVisible();
  }
  await page.getByRole("button", { name: "Mark the set", exact: true }).click();
}

test.describe("/think/codes/signals", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e316");
  });

  test("the page offers three levels, the back link and a new set", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes/signals");
    await expect(page.getByRole("heading", { name: "Signal Desk", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to Codebreaker", exact: true })).toHaveAttribute("href", "/think/codes");
    await expect(page.getByText("No AI is used on this page.")).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(3);
    await expect(page.getByRole("button", { name: "New set of 8", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("judging works by button and key, survives a reload, and discarding asks first", async ({ page }) => {
    const problems = watchPage(page);
    await startSet(page);
    const mark = page.getByRole("button", { name: "Mark the set", exact: true });
    await expect(mark).toBeDisabled();

    await page.getByRole("button", { name: "Clean", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Message 2 of 8", exact: true })).toBeVisible();
    await page.keyboard.press("2");
    await expect(judged(page, 2)).toBeVisible();
    await expect(page.getByRole("button", { name: /#1 .*clean/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /#2 .*coded/ })).toBeVisible();

    await page.reload();
    await expect(judged(page, 2)).toBeVisible();

    await page.getByRole("button", { name: "New set", exact: true }).click();
    await page.getByRole("button", { name: "Keep this set", exact: true }).click();
    await expect(judged(page, 2)).toBeVisible();
    await page.getByRole("button", { name: "Change level", exact: true }).click();
    await page.getByRole("button", { name: "Discard 2 judged and choose a level", exact: true }).click();
    await expect(page.getByRole("button", { name: "New set of 8", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the test bench rewrites the message", async ({ page }) => {
    const problems = watchPage(page);
    await startSet(page);
    const backwards = page.getByRole("button", { name: "Read backwards", exact: true });
    await backwards.click();
    await expect(backwards).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Test result:")).toBeAttached();
    await expectHealthy(page, problems);
  });

  test("marking shows the score, each message, the record and a next set", async ({ page }) => {
    const problems = watchPage(page);
    await startSet(page);
    await judgeAll(page, "Coded");
    await expect(page.getByRole("heading", { name: /^\d of 8 judged correctly$/ })).toBeVisible();
    await expect(page.locator("summary").filter({ hasText: /^#\d+ was (clean|coded): you were (right|wrong)$/ })).toHaveCount(8);
    await expect(page.getByRole("heading", { name: /^Your record over (\d+|200 or more) sets?$/ })).toBeVisible();
    await expect(page.getByText(/Coded messages caught: .*Clean messages wrongly flagged: /)).toBeVisible();
    await expect(page.getByText("This record is not tied to a skill.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: /^Next set at level \d$/ }).click();
    await expect(page.getByRole("heading", { name: "Message 1 of 8", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
