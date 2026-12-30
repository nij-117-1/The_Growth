import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/think/codes", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e315");
  });

  test("the page loads, shows its heading, example and links to the sub-tools", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await expect(page.getByRole("heading", { name: "Codebreaker", exact: true })).toBeVisible();
    await expect(page.getByText("WKH GRRU LV RSHQ")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your codebook" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Related code practice" }).getByRole("link", { name: /Signal Desk/ })).toHaveAttribute("href", "/think/codes/signals");
    await expect(page.getByRole("link", { name: /Steganography Lab/ })).toHaveAttribute("href", "/think/codes/stego");
    await expectHealthy(page, problems);
  });

  test("the level picker lists three levels and the AI case button is set up (not clicked)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    const level = page.getByRole("combobox", { name: /^Level/ });
    await expect(level.locator("option")).toHaveCount(3);
    await expect(level.locator("option").nth(0)).toContainText("Concealment");
    await expect(level.locator("option").nth(1)).toContainText("Letter substitution");
    await expect(level.locator("option").nth(2)).toContainText("Symbol systems");
    // Not exercised: "New AI case" calls the AI model.
    await expect(page.getByRole("button", { name: "New AI case" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a ready-made case shows the intercept, the form and the cipher bench", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await expect(page.getByText(/Ready-made scene/)).toBeVisible();
    await expect(page.getByRole("group", { name: "1. Which method is it?" })).toBeVisible();
    await expect(page.getByLabel("2. Decoded message")).toBeEnabled();
    await expect(page.getByRole("complementary", { name: "Cipher bench" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Check", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a wrong check is marked and goes on the record", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await page.getByRole("group", { name: "1. Which method is it?" }).locator("label").first().click();
    await page.getByLabel("2. Decoded message").fill("NOT A REAL MESSAGE");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Not yet decoded$/ })).toBeVisible();
    await expect(page.getByText(/Message: not yet\./)).toBeVisible();
    await expect(page.getByRole("region", { name: "Your codebook" }).getByText(/decoded \d+ of \d+/).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a hint is added to the list and counts down", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await expect(page.getByRole("button", { name: "Hint (3 left)" })).toBeVisible();
    await page.getByRole("button", { name: "Hint (3 left)" }).click();
    await expect(page.getByRole("button", { name: "Hint (2 left)" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Hints" }).getByRole("listitem")).toHaveCount(1);
    await expectHealthy(page, problems);
  });

  test("show solution reveals the steps; the AI debrief is shown but not clicked", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await page.getByRole("button", { name: "Show solution" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Solution$/ })).toBeVisible();
    await expect(page.locator("section ul li").filter({ hasText: /^Message: / }).first()).toBeVisible();
    // Not exercised: "Get AI debrief" calls the AI model.
    await expect(page.getByRole("button", { name: "Get AI debrief" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the cipher bench shift tester moves the text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    const bench = page.getByRole("complementary", { name: "Cipher bench" });
    await bench.getByText("Shift tester").click();
    await expect(bench.getByRole("status")).toHaveText("Back 0");
    await bench.getByRole("button", { name: "Shift back one more" }).click();
    await expect(bench.getByRole("status")).toHaveText("Back 1");
    await expectHealthy(page, problems);
  });

  test("replacing a case with unfinished work asks first", async ({ page }) => {
    await page.goto("/think/codes");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await page.getByLabel("2. Decoded message").fill("HALF AN ANSWER");
    await page.getByRole("button", { name: "Ready-made case" }).click();
    await expect(page.getByRole("button", { name: "Discard this case?" })).toBeVisible();
    await expect(page.getByLabel("2. Decoded message")).toHaveValue("HALF AN ANSWER");
    await page.getByRole("button", { name: "Discard this case?" }).click();
    await expect(page.getByLabel("2. Decoded message")).toHaveValue("");
  });

  test("the worksheet fills every copy of a symbol", async ({ page }) => {
    await page.goto("/think/codes");
    await page.getByRole("textbox", { name: "Letter for R" }).first().fill("o");
    for (const box of await page.getByRole("textbox", { name: "Letter for R" }).all()) await expect(box).toHaveValue("O");
  });
});
