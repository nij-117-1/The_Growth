import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The seeded account has no chosen language pair, so My Words shows only the pair prompt. The saved
// word list, review round and search box appear after a pair is chosen; this spec does not change the
// fake account's pair (no "Start learning"), so those parts are not reached here.
test.describe("/linguistic/words", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e228");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/words");
    await expect(page.getByRole("heading", { name: "My Words", level: 1 })).toBeVisible();
    await expect(page.getByText("Words you saved, brought back just before you are likely to forget them.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("asks for a language pair before saved words are shown", async ({ page }) => {
    await page.goto("/linguistic/words");
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible();
    await expect(page.getByText("Your saved words will appear here")).toBeVisible();
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
    await expect(page.getByRole("button", { name: /^Review \d+$/ })).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Search my words" })).toHaveCount(0);
  });

  test("the Choose a pair link leads to the language pair setup", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/words");
    await page.getByRole("link", { name: "Choose a pair" }).click();
    await expect(page).toHaveURL(/\/linguistic\/?$/);
    await expect(page.getByRole("heading", { name: "Learn a language by using it" })).toBeVisible();
    await expectHealthy(page, problems);
  });
});
