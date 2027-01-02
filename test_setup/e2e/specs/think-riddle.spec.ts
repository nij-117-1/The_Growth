import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/riddle", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e330");
    await page.goto("/think/riddle");
    await expect(page.getByRole("button", { name: /^Sessions\./ })).toBeVisible();
  });

  test("the page opens straight on the riddle, with a session switcher", async ({ page }) => {
    const problems = watchPage(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Logic Games", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Riddles", exact: true })).toHaveAttribute("aria-current", "page");
    await page.getByRole("button", { name: /^Sessions\./ }).click();
    await expect(page.getByRole("heading", { name: "Your riddles" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the start card offers level, theme and a warm-up example", async ({ page }) => {
    await expect(page.getByRole("radio", { name: "Intermediate" })).toBeChecked();
    await expect(page.getByLabel("Theme (optional)")).toHaveAttribute("placeholder", "e.g. lighthouses, space");
    await expect(page.getByRole("button", { name: "Give me a riddle" })).toBeEnabled();
    await page.getByText("Show the answer").click();
    await expect(page.getByText("A keyboard.", { exact: false })).toBeVisible();
  });

  test("the More options section reveals riddle type and thinking skill", async ({ page }) => {
    await page.getByText("More options", { exact: false }).click();
    await expect(page.getByText("Riddle Type", { exact: true })).toBeVisible();
    await expect(page.getByText("Thinking skill", { exact: true })).toBeVisible();
  });

  test("a theme suggestion fills the theme and a second tap clears it", async ({ page }) => {
    const theme = page.getByLabel("Theme (optional)");
    const chip = page.getByRole("group", { name: "Theme ideas" }).getByRole("button", { name: "space" });
    await chip.click();
    await expect(theme).toHaveValue("space");
    await chip.click();
    await expect(theme).toHaveValue("");
  });

  // Not exercised on purpose: generating, checking an answer and hints all call an AI model, so the
  // riddle view and the past-riddle list (which need a riddle to exist) are not covered here.
});
