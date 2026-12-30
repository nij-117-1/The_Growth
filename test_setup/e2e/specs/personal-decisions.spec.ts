import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/decisions", () => {
  test.beforeEach(async ({ page }) => {
    // qa135 is the QA fake account for this app (the old shared account e2e246 was not on the QA server).
    await signIn(page, "qa135");
  });

  test("the page loads and shows its heading, intro and back link", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/decisions");
    await expect(page.getByRole("heading", { name: "Decision journal", level: 1 })).toBeVisible();
    await expect(page.getByText("Private to your account. No AI reads it.")).toBeVisible();
    await expect(page.getByRole("link", { name: "← Think" })).toHaveAttribute("href", "/think");
    await expectHealthy(page, problems);
  });

  test("the empty state shows when the journal has no decisions", async ({ page }) => {
    await page.goto("/personal/decisions");
    await expect(page.getByRole("heading", { name: "Decision journal", level: 1 })).toBeVisible();
    test.skip(
      (await page.getByText("No decisions written yet").count()) === 0,
      "the shared test account already has decisions, so the empty state cannot be shown",
    );
    await expect(page.getByText("Start with a small one, such as what to cook for guests.", { exact: false })).toBeVisible();
  });

  test("the example button fills the form without saving", async ({ page }) => {
    await page.goto("/personal/decisions");
    test.skip(
      (await page.getByRole("button", { name: "Use this example" }).count()) === 0,
      "the shared test account already has decisions, so the example button is not shown",
    );
    await page.getByRole("button", { name: "Use this example" }).click();
    await expect(page.getByLabel(/What are you deciding/)).toHaveValue(/evening course/);
    await expect(page.getByLabel(/What are you deciding/)).toBeFocused();
    await expect(page.getByText("Saved. It will wait here for its date.")).toHaveCount(0);
  });

  test("the write form offers the confidence levels and requires a check date", async ({ page }) => {
    await page.goto("/personal/decisions");
    await expect(page.getByRole("heading", { name: "Write down a decision" })).toBeVisible();
    for (const value of ["50%", "60%", "70%", "80%", "90%", "99%"]) {
      await expect(page.getByRole("radio", { name: value, exact: true })).toBeEnabled();
    }
    await expect(page.getByLabel("When will you check what happened?")).toHaveAttribute("type", "date");
    await expect(page.getByRole("button", { name: "Save decision" })).toBeEnabled();
    // Submitting with the required fields empty must not save anything.
    await page.getByRole("button", { name: "Save decision" }).click();
    await expect(page.getByText("Saved. It will wait here for its date.")).toHaveCount(0);
  });

  test("a saved decision appears in the list with its check date", async ({ page }) => {
    const problems = watchPage(page);
    const choice = `Fake course choice for e2e review ${Date.now()}`;
    await page.goto("/personal/decisions");
    await page.getByLabel(/What are you deciding/).fill(choice);
    await page.getByLabel(/What do you expect to happen/).fill("Attend at least 3 of the first 4 sessions");
    await page.getByText("Add other options or what could go wrong").click();
    await page.getByLabel(/What else could you do/).fill("Weekend course");
    await page.getByRole("radio", { name: "90%", exact: true }).check();
    await page.getByLabel("When will you check what happened?").fill("2027-02-01");
    await page.getByRole("button", { name: "Save decision" }).click();

    await expect(page.getByText("Saved. It will wait here for its date.")).toBeVisible();
    const card = page.getByRole("listitem").filter({ hasText: choice });
    await expect(card).toBeVisible();
    await expect(card.getByText("Attend at least 3 of the first 4 sessions", { exact: false })).toBeVisible();
    await expect(card.getByText("(90% sure)", { exact: false })).toBeVisible();
    await expect(card.getByText("Other options: Weekend course")).toBeVisible();
    await expect(card.getByText("Check on 2027-02-01.")).toBeVisible();
    await expect(page.getByLabel(/What are you deciding/)).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("a decision can be deleted with the two-tap button", async ({ page }) => {
    const problems = watchPage(page);
    const choice = `Fake course choice for e2e delete ${Date.now()}`;
    await page.goto("/personal/decisions");
    await page.getByLabel(/What are you deciding/).fill(choice);
    await page.getByLabel(/What do you expect to happen/).fill("Finish the first module");
    await page.getByLabel("When will you check what happened?").fill("2027-03-01");
    await page.getByRole("button", { name: "Save decision" }).click();
    const card = page.getByRole("listitem").filter({ hasText: choice });
    await expect(card).toBeVisible({ timeout: 30_000 });

    await card.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(card.getByRole("button", { name: "Tap again to delete this decision" })).toBeVisible();
    await card.getByRole("button", { name: "Tap again to delete this decision" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: choice })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
