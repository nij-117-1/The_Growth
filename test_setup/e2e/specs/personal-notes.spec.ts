import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/personal/notes", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e263");
  });

  test("the page loads and shows its heading and the note browser", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await expect(page.getByRole("heading", { level: 1, name: "Notes" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Notes browser" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New note", exact: true }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("first-run start screen offers templates when no note is open", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await expect(page.getByRole("heading", { name: /Write your first note|What’s on your mind\?/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Or start from" })).toBeVisible();
    for (const name of ["Meeting notes", "To-do list", "Idea"]) {
      await expect(page.getByRole("button", { name: new RegExp(name) })).toBeVisible();
    }
    await expect(page.getByText("Example:").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("quick capture saves a fake note and confirms the file", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await page.getByLabel("Quick capture").fill("Fake idea: water the test plants on Friday");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("new note opens the editor, accepts text and shows it in Read mode", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await page.getByRole("button", { name: "New note", exact: true }).first().click();
    await expect(page.getByLabel("Note title")).toBeVisible();
    const editor = page.getByRole("textbox", { name: "Note text" });
    await expect(editor).toBeVisible();
    await editor.click();
    await page.keyboard.type("Fake shopping list: oat milk and two lemons");
    await expect(page.getByRole("status").filter({ hasText: /Saved|Saving/ }).first()).toBeVisible();
    await page.getByRole("group", { name: "Write or read" }).getByRole("button", { name: "Read" }).click();
    await expect(page.getByRole("article", { name: "Note preview" }).getByText("Fake shopping list: oat milk and two lemons")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("search with no match shows the empty search message and can be cleared", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await page.getByLabel("Search all notes").fill("zzq-no-such-fake-word");
    await expect(page.getByText("No notes match “zzq-no-such-fake-word”.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByLabel("Search all notes")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("trash opens its dialog and closes it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/personal/notes");
    await page.getByRole("button", { name: "Open trash" }).click();
    await expect(page.getByRole("dialog").getByText("Trash", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
