import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Fake example text from the page's own "Partner" choice. No AI call is made by these tests. */
const PARTNER_EXAMPLE = "We keep arguing about who does the housework.";

test.describe("/communicate/everyday-talk", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e051");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    await expect(page.getByRole("heading", { name: "Everyday Conversations", exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("The AI plays the other person.", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup shows all who-you-are-talking-to choices, with Partner chosen first", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    const group = page.getByRole("group", { name: "Who are you talking to?" });
    await expect(group).toBeVisible({ timeout: 20_000 });
    for (const label of ["Partner", "Parent", "Friend", "Colleague", "Brother or sister", "Child", "Grandparent", "Manager", "Neighbour", "Teacher", "Housemate", "Someone else"]) {
      await expect(group.getByRole("radio", { name: label, exact: true })).toBeAttached();
    }
    await expect(group.getByRole("radio", { name: "Partner", exact: true })).toBeChecked();
    await group.getByRole("radio", { name: "Parent", exact: true }).check({ force: true });
    await expect(group.getByRole("radio", { name: "Parent", exact: true })).toBeChecked();
    await expect(group.getByRole("radio", { name: "Partner", exact: true })).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("Use the example fills in the situation, and the start button needs words before it enables", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    const situation = page.getByLabel("What is it about?");
    const start = page.getByRole("button", { name: "Start conversation" });
    await expect(situation).toBeVisible({ timeout: 20_000 });
    await expect(start).toBeDisabled();

    await page.getByRole("button", { name: "Use the example" }).click();
    await expect(situation).toHaveValue(PARTNER_EXAMPLE);
    // Still disabled: the opening words are empty. Typing them enables the button without clicking it.
    await expect(start).toBeDisabled();
    await page.getByLabel("Your opening words").fill("Can we split the chores this week?");
    await expect(start).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the empty conversation shows an example, and the start hint names what is still missing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    await expect(page.getByText("Example, not from the AI:")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("To start, add what it is about and your opening words.")).toBeVisible();
    await page.getByLabel("Your opening words").fill("Hi");
    await expect(page.getByText("To start, add what it is about.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the practise-holding-a-no option can be ticked and unticked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    const push = page.getByRole("checkbox", { name: /Practise holding a “no”/ });
    await expect(push).toBeVisible({ timeout: 20_000 });
    await expect(push).not.toBeChecked();
    await push.check();
    await expect(push).toBeChecked();
    await push.uncheck();
    await expect(push).not.toBeChecked();
    await expectHealthy(page, problems);
  });

  test("the links to hard talk planning and back to Feel point to the right pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    await expect(page.getByRole("link", { name: "Big talk coming? Plan it first" })).toHaveAttribute("href", "/communicate/hard-talk");
    await expect(page.getByRole("link", { name: "← Feel" })).toHaveAttribute("href", "/personal/feel");
    await expectHealthy(page, problems);
  });

  test("a sentence about danger shows the safety note with help lines, before any AI reply", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/everyday-talk");
    await expect(page.getByLabel("What is it about?")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("alert").filter({ hasText: "You matter" })).toHaveCount(0);
    await page.getByLabel("What is it about?").fill("I have been thinking about how to end it all.");
    await expect(page.getByText("You matter, and you don't have to handle this alone.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
