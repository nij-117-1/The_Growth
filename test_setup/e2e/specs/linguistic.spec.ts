import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// The seeded account has no chosen language pair yet, so /linguistic shows the first-run setup.
// These tests stop before "Start learning" so the fake account's saved pair is never changed.
test.describe("/linguistic", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e201");
  });

  test("the page loads and shows the first-run pair setup", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic");
    await expect(page.getByRole("heading", { name: "Learn a language by using it" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "I speak" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "I am learning" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "My level" })).toBeVisible();
    await expect(page.getByLabel("My goal (optional)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start learning" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("asks for the language being learned before it saves", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic");
    await page.getByRole("button", { name: "Start learning" }).click();
    await expect(page.locator("p[role='alert']")).toHaveText("Choose the language you are learning.");
    await expectHealthy(page, problems);
  });

  test("the language picker offers presets and a custom option", async ({ page }) => {
    await page.goto("/linguistic");
    await page.getByRole("combobox", { name: "I am learning" }).click();
    await expect(page.getByRole("option", { name: "Spanish" })).toBeVisible();
    await expect(page.getByRole("option", { name: "Custom…" })).toBeVisible();
    await page.getByRole("option", { name: "Spanish" }).click();
    await expect(page.getByRole("combobox", { name: "I am learning" })).toContainText("Spanish");
  });

  test("a custom language can be typed in", async ({ page }) => {
    await page.goto("/linguistic");
    await page.getByRole("combobox", { name: "I am learning" }).click();
    await page.getByRole("option", { name: "Custom…" }).click();
    const custom = page.getByLabel("I am learning, custom");
    await expect(custom).toBeVisible();
    await custom.fill("Zarnish Test");
    await expect(custom).toHaveValue("Zarnish Test");
  });

  test("the level picker lists the CEFR levels", async ({ page }) => {
    await page.goto("/linguistic");
    await page.getByRole("combobox", { name: "My level" }).click();
    await expect(page.getByRole("option", { name: /A1/ })).toBeVisible();
    await expect(page.getByRole("option", { name: /C2/ })).toBeVisible();
    await page.keyboard.press("Escape");
  });
});
