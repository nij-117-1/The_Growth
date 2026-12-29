import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/general/charts", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e092");
  });

  test("the page loads and shows the session list with its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your chart sessions" })).toBeVisible();
    await expect(page.locator("header").getByRole("button", { name: "New session", exact: true })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new session opens the chart form with its example buttons and an empty result", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await expect(page.getByRole("button", { name: "All sessions" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Load an example" })).toBeVisible();
    for (const name of ["Bar", "Line", "Doughnut"]) {
      await expect(page.getByRole("group", { name: "Load an example" }).getByRole("button", { name: name, exact: true })).toBeVisible();
    }
    await expect(page.getByText("No chart yet")).toBeVisible();
    // Not clicked: pressing it sends the data to an AI model.
    await expect(page.getByRole("button", { name: "Generate chart" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the Line example fills in the data and the chart request", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await page.getByRole("group", { name: "Load an example" }).getByRole("button", { name: "Line", exact: true }).click();
    await expect(page.getByLabel("Your data", { exact: true })).toHaveValue(/Week, Visitors, Sign-ups/);
    await expect(page.getByLabel("What chart do you want?", { exact: true })).toHaveValue(/Line chart with two smooth lines/);
    await expectHealthy(page, problems);
  });

  test("typing your own data and a chart request keeps what was typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await page.getByLabel("Your data", { exact: true }).fill("Fruit, Count\nApples, 4\nPears, 7");
    await page.getByLabel("What chart do you want?", { exact: true }).fill("Pie chart of fruit counts");
    await expect(page.getByLabel("Your data", { exact: true })).toHaveValue(/Apples, 4/);
    await expect(page.getByLabel("What chart do you want?", { exact: true })).toHaveValue("Pie chart of fruit counts");
    await expectHealthy(page, problems);
  });

  test("pasting chart code switches to update mode and Start a new chart clears it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await page.getByText("Start from your own code").click();
    const codeBox = page.getByLabel("Chart code (optional)", { exact: true });
    await codeBox.fill("<div>sample chart</div>");
    // Code present: the button and the request label now refer to changing the chart.
    // Not clicked: "Update chart" sends the code to an AI model.
    await expect(page.getByRole("button", { name: "Update chart" })).toBeEnabled();
    await expect(page.getByLabel("What should change?", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Start a new chart" }).click();
    await expect(codeBox).toHaveValue("");
    await expect(page.getByRole("button", { name: "Generate chart" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("All sessions returns to the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/charts");
    await page.locator("header").getByRole("button", { name: "New session", exact: true }).click();
    await page.getByRole("button", { name: "All sessions" }).click();
    await expect(page.getByRole("heading", { name: "Your chart sessions" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
