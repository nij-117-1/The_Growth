import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The seeded account has no chosen language pair, so the drill and the AI reference stay hidden
// behind the pair prompt. These tests stop before "Start learning" so the fake account's saved
// pair is never changed. The listening drill itself is not reached without a pair, so it is not exercised here.
test.describe("/linguistic/numbers", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e211");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/numbers");
    await expect(page.getByRole("heading", { name: "Numbers and Time", level: 1 })).toBeVisible();
    await expect(page.getByText("Hear it, type what you heard. The range grows with your level.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("asks for a language pair before the drill can be used", async ({ page }) => {
    await page.goto("/linguistic/numbers");
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
  });

  test("hides the practice tabs, drill and AI reference until a pair is chosen", async ({ page }) => {
    await page.goto("/linguistic/numbers");
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible();
    await expect(page.getByRole("group", { name: "What to practise" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Start listening" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show the reference" })).toHaveCount(0);
    await expect(page.getByRole("section", { name: /How to say numbers/ })).toHaveCount(0);
  });

  test("the Choose a pair link leads to the language pair setup", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/numbers");
    await page.getByRole("link", { name: "Choose a pair" }).click();
    await expect(page).toHaveURL(/\/linguistic\/?$/);
    await expect(page.getByRole("heading", { name: "Learn a language by using it" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
