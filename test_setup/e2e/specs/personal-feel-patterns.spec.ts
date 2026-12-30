import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ROUTE = "/personal/feel/patterns";
const NOTE = "E2E fake note: I go quiet when I am tired.";

test.describe("/personal/feel/patterns", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e250");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "What helps me", level: 1 })).toBeVisible();
    await expect(page.getByText("Your patterns, counted from what you saved.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the three sections and the back link to Feel", async ({ page }) => {
    await page.goto(ROUTE);
    await expect(page.getByRole("heading", { name: "What usually helps you" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Check-in patterns" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "This week: what did you notice about yourself?" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Monthly self-rating" })).toBeVisible();
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
  });

  test("the summary leads with one next step: progress to patterns, or the strongest help", async ({ page }) => {
    await page.goto(ROUTE);
    const summary = page.getByRole("region", { name: "Summary" });
    await expect(
      summary.getByText(/Patterns start at 10 check-ins\. You have \d+\./).or(summary.getByText(/Your strongest help so far:/)).or(summary.getByText("Your patterns are ready below.")),
    ).toBeVisible();
    await expect(summary.getByRole("link", { name: "Check in now" })).toHaveAttribute("href", "/personal/feel/check-in");
  });

  test("check-in patterns show either counted patterns or the empty-state prompt", async ({ page }) => {
    await page.goto(ROUTE);
    const section = page.locator("section").filter({ has: page.getByRole("heading", { name: "Check-in patterns" }) });
    await expect(
      section.getByText(/Patterns appear after 10 check-ins\. You have \d+\./).or(section.getByText("Most common feelings:")),
    ).toBeVisible();
  });

  test("saving a note shows it on the page, and it can be deleted", async ({ page }) => {
    await page.goto(ROUTE);
    const save = page.getByRole("button", { name: "Save", exact: true });
    await expect(save).toBeDisabled();

    await page.getByLabel("What did you notice about yourself?").fill(NOTE);
    await expect(save).toBeEnabled();
    await save.click();

    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
    await expect(page.getByText(NOTE)).toBeVisible();

    const item = page.locator("li").filter({ hasText: NOTE });
    await item.getByRole("button", { name: "Delete" }).click();
    await item.getByRole("button", { name: "Tap again to delete this note" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Deleted\.$/ })).toBeVisible();
    await expect(page.getByText(NOTE)).toHaveCount(0);
  });

  test("monthly self-rating saves once all five items are answered", async ({ page }) => {
    await page.goto(ROUTE);
    // The form is open when there is no rating yet, and closed otherwise. Open it only if closed.
    const details = page.locator("details").filter({ hasText: "Rate this month" });
    await expect(details.locator("summary")).toBeVisible();
    if (!(await details.evaluate((el) => (el as HTMLDetailsElement).open))) {
      await details.locator("summary").click();
    }
    await expect(details).toHaveAttribute("open", "");

    const saveRating = page.getByRole("button", { name: "Save rating" });
    await expect(saveRating).toBeDisabled();
    await expect(page.getByText("Answer all five to save.")).toBeVisible();

    const fieldsets = page.locator("form fieldset");
    await expect(fieldsets).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      // The radio is visually hidden under its chip label, so click the visible chip as a learner would.
      await fieldsets.nth(i).getByText("Often", { exact: true }).click();
      await expect(fieldsets.nth(i).getByLabel("Often", { exact: true })).toBeChecked();
    }
    await expect(saveRating).toBeEnabled();
    await saveRating.click();

    await expect(page.getByRole("status").filter({ hasText: /^Saved\.$/ })).toBeVisible();
    await expect(page.getByText("I notice what I am feeling:")).toBeVisible();
    await expect(page.getByText("Often", { exact: true }).first()).toBeVisible();
  });
});
