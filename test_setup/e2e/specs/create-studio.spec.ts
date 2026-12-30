import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake data only. "Show my tools" only navigates; no AI model is called on this page.
const FAKE_FIELD = "pottery glazing";

test.describe("/create/studio", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e065");
  });

  test("the page loads and shows its heading, the field form and the studio cards", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio");
    await expect(page.getByRole("heading", { name: "Craft Studios", level: 1 })).toBeVisible();
    await expect(page.getByText("Pick what you want to practise.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Any other field" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Studios", level: 2 })).toBeVisible();
    const cards = page.getByRole("list").filter({ has: page.getByRole("link", { name: /^Music/ }) });
    await expect(cards.getByRole("link")).toHaveCount(9);
    await expect(cards.getByText("Try today")).toHaveCount(9);
    await expectHealthy(page, problems);
  });

  test("empty field: Show my tools asks for a field and does not navigate", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio");
    const field = page.getByRole("textbox", { name: "Practising something else? Type any field" });
    await expect(field).toHaveValue("");
    await page.getByRole("button", { name: "Show my tools" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Type a field first" })).toHaveText(/Type a field first, for example/);
    await expect(page).toHaveURL(/\/create\/studio\/?$/);
    await expectHealthy(page, problems);
  });

  test("typing a field and pressing Show my tools opens the any-field studio", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio");
    await page.getByRole("textbox", { name: "Practising something else? Type any field" }).fill(FAKE_FIELD);
    await page.getByRole("button", { name: "Show my tools" }).click();
    await expect(page).toHaveURL(/\/create\/studio\/any$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("clicking a studio card opens that studio", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/create/studio");
    await page.getByRole("link", { name: /^Music/ }).click();
    await expect(page).toHaveURL(/\/create\/studio\/music$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });
});
