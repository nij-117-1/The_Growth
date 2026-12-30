import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/learn/pareto-topics/new", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e178");
  });

  test("the page loads and shows its heading and form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/pareto-topics/new");
    await expect(page.getByRole("heading", { name: "New topic list" })).toBeVisible();
    await expect(page.getByLabel("Field or subject")).toBeVisible();
    await expect(page.getByLabel("Level to achieve")).toBeVisible();
    await expect(page.getByRole("link", { name: "All topic lists" })).toHaveAttribute("href", "/learn/pareto-topics");
    await expectHealthy(page, problems);
  });

  test("the empty first-run form starts with blank field and level presets", async ({ page }) => {
    await page.goto("/learn/pareto-topics/new");
    await expect(page.getByLabel("Field or subject")).toHaveValue("");
    await expect(page.getByLabel("Level to achieve")).toHaveValue("beginner");
    await expect(page.getByLabel("Field or subject")).toHaveAttribute("placeholder", "e.g. Data analysis");
  });

  test("typing a field and level keeps them after a reload", async ({ page }) => {
    await page.goto("/learn/pareto-topics/new");
    await page.getByLabel("Field or subject").fill("Gardening basics");
    await page.getByLabel("Level to achieve").fill("intermediate");
    await expect(page.getByLabel("Field or subject")).toHaveValue("Gardening basics");

    await page.reload();
    await expect(page.getByLabel("Field or subject")).toHaveValue("Gardening basics", { timeout: 10_000 });
    await expect(page.getByLabel("Level to achieve")).toHaveValue("intermediate");
  });

  test("Reset clears the typed fields", async ({ page }) => {
    await page.goto("/learn/pareto-topics/new");
    await page.getByLabel("Field or subject").fill("Woodworking");
    await page.getByRole("button", { name: "Reset form" }).click();
    await expect(page.getByLabel("Field or subject")).toHaveValue("");
    await expect(page.getByLabel("Level to achieve")).toHaveValue("beginner");
  });

  test("the field passed in the URL fills the form, and the optional goal opens", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/pareto-topics/new?field=Data%20analysis");
    await expect(page.getByLabel("Field or subject")).toHaveValue("Data analysis", { timeout: 10_000 });

    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("Your goal")).toBeVisible();
    await expect(page.getByLabel("Instructions (optional)")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("an example chip fills the field and goal, and hides once the field has text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/learn/pareto-topics/new");
    const examples = page.getByRole("group", { name: "Examples" });
    await examples.getByRole("button", { name: "Data analysis" }).click();
    await expect(page.getByLabel("Field or subject")).toHaveValue("Data analysis");
    await page.getByRole("button", { name: "More options" }).click();
    await expect(page.getByLabel("Your goal")).toHaveValue("Get a first job as an analyst");
    await expect(examples).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Generate button is shown and enabled, but not pressed", async ({ page }) => {
    // Not exercised: "Generate topics" calls the AI model, so this only checks it is available.
    await page.goto("/learn/pareto-topics/new");
    await expect(page.getByRole("button", { name: "Generate topics" })).toBeEnabled();
    await expect(page.getByText("sent to the AI model", { exact: false })).toBeVisible();
  });
});
