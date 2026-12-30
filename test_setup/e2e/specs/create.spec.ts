import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/create", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e059");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create");
    await expect(page.getByRole("heading", { name: "Creative Exercises" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("lists the creative exercises with their links", async ({ page }) => {
    await page.goto("/create");
    await expect(page.getByRole("link", { name: /^Idea Gym\s/ })).toHaveAttribute("href", "/create/idea-gym");
    await expect(page.getByRole("link", { name: /^Idea Mixer\s/ })).toHaveAttribute("href", "/create/mixer");
    await expect(page.getByRole("link", { name: /^Creative Challenge\s/ })).toHaveAttribute("href", "/gym/x/create-challenge");
    await expect(page.getByRole("link", { name: /^Reinvent It\s/ })).toHaveAttribute("href", "/gym/x/create-reinvent");
    await expect(page.getByRole("link", { name: /^Creative Unblock\s/ })).toHaveAttribute("href", "/gym/x/create-unblock");
    await expect(page.getByRole("link", { name: /^Inspiration Journal\s/ })).toHaveAttribute("href", "/gym/x/create-journal");
  });

  test("shows the empty state of the try-it list with example ideas", async ({ page }) => {
    await page.goto("/create");
    await expect(page.getByRole("heading", { name: "Try it this week" })).toBeVisible();
    await expect(page.getByText("No tries yet")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Cook the soup idea for one person" }).click();
    await expect(page.getByLabel("The idea and your first small step")).toHaveValue("Cook the soup idea for one person");
  });

  test("opens the Idea Gym from its card", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create");
    await page.getByRole("link", { name: /^Idea Gym\s/ }).click();
    await expect(page).toHaveURL(/\/create\/idea-gym/);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adds an idea to the try-it list and deletes it again", async ({ page }) => {
    const problems = watchPage(page);
    const idea = "E2E fake idea: bake bread for one neighbour";
    await page.goto("/create");
    await page.getByLabel("The idea and your first small step").fill(idea);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(idea)).toBeVisible();

    await page.getByRole("button", { name: "Delete" }).first().click();
    await expect(page.getByText("Tap again to delete this idea")).toBeVisible();
    await page.getByRole("button", { name: "Tap again to delete this idea" }).click();
    await expect(page.getByText(idea)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("reports what happened, then the idea moves to Done", async ({ page }) => {
    const problems = watchPage(page);
    const idea = "E2E fake idea: ask two friends for a photo walk";
    await page.goto("/create");
    await page.getByLabel("The idea and your first small step").fill(idea);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Added. Try it in real life")).toBeVisible();

    const row = page.getByRole("listitem").filter({ hasText: idea });
    await expect(row.getByText("Waiting for a result")).toBeVisible();
    await row.getByLabel("What happened when you tried it?").fill("E2E fake result: it was fun");
    await row.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("What happened: E2E fake result: it was fun")).toBeVisible();
    await page.waitForLoadState("networkidle");

    const doneGroup = page.locator("details", { hasText: "Done (" });
    if (!(await doneGroup.evaluate((el) => (el as HTMLDetailsElement).open))) await doneGroup.locator("summary").click();
    await row.getByRole("button", { name: "Delete" }).click();
    await row.getByRole("button", { name: "Tap again to delete this idea" }).click();
    await expect(page.getByText(idea)).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("links to My progress", async ({ page }) => {
    await page.goto("/create");
    await expect(page.getByRole("link", { name: "My progress" })).toHaveAttribute("href", "/gym/progress");
  });
});
