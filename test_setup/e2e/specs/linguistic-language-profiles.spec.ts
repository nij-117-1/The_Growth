import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const NEW_NAME = "Fake Pair Spanish";
const RENAMED = "Fake Pair Renamed";

/** The profile rows in the list only, so the undo toast (which repeats the name) is not matched. */
function profileRow(page: Page, name: string) {
  return page.getByRole("list", { name: "Language profiles" }).getByRole("listitem").filter({ hasText: name });
}

test.describe("/linguistic/language-profiles", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e205");
  });

  test("the page loads with its heading, add button and profile list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-profiles");
    await expect(page.getByRole("heading", { name: "Language profiles" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add profile" })).toBeEnabled();
    const list = page.getByRole("list", { name: "Language profiles" });
    await expect(list).toBeVisible();
    await expect(list.getByRole("listitem").first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("adding a profile with a chosen pair saves it and makes it active", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/linguistic/language-profiles");
    await page.getByRole("button", { name: "Add profile" }).click();
    await expect(page.getByRole("heading", { name: "New profile" })).toBeVisible();

    await page.getByLabel("Profile name").fill(NEW_NAME);
    await page.getByRole("combobox", { name: "Target language" }).click();
    await page.getByRole("option", { name: "Spanish", exact: true }).click();
    await page.getByRole("button", { name: "Save and use" }).click();

    // Filtered by text: the Next.js dev indicator is also a status region in development.
    await expect(page.getByRole("status").filter({ hasText: /Saved Fake Pair Spanish/ })).toHaveText(
      /Saved Fake Pair Spanish\. Your tools now use it\./,
    );
    const row = profileRow(page, NEW_NAME);
    await expect(row).toContainText("Active");
    await expect(row).toContainText("English → Spanish");
    await expect(page.getByRole("region", { name: "Your tools use" })).toContainText("English → Spanish");
    await expectHealthy(page, problems);
  });

  test("a pair with the same native and target language is refused", async ({ page }) => {
    await page.goto("/linguistic/language-profiles");
    await page.getByRole("button", { name: "Add profile" }).click();
    await page.getByRole("combobox", { name: "Native language" }).click();
    await page.getByRole("option", { name: "French", exact: true }).click();
    await page.getByRole("combobox", { name: "Target language" }).click();
    await page.getByRole("option", { name: "French", exact: true }).click();
    await page.getByRole("button", { name: "Save and use" }).click();

    await expect(page.getByRole("alert").filter({ hasText: "must be different" })).toHaveText(
      "Native and target language must be different.",
    );
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { name: "Language profiles" })).toBeVisible();
  });

  test("editing a profile renames it in the list", async ({ page }) => {
    await page.goto("/linguistic/language-profiles");
    const row = profileRow(page, NEW_NAME);
    await expect(row).toBeVisible();
    await page.getByRole("button", { name: `Edit profile ${NEW_NAME}` }).click();
    await expect(page.getByRole("heading", { name: "Edit profile" })).toBeVisible();

    await page.getByLabel("Profile name").fill(RENAMED);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByRole("heading", { name: "Language profiles" })).toBeVisible();
    await expect(profileRow(page, RENAMED)).toBeVisible();
  });

  test("deleting a profile offers undo, and undo keeps it", async ({ page }) => {
    await page.goto("/linguistic/language-profiles");
    await page.getByRole("button", { name: `Edit profile ${RENAMED}` }).click();
    await page.getByRole("button", { name: `Delete profile ${RENAMED}` }).click();

    await expect(page.getByText(`Deleted profile ${RENAMED}`)).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(profileRow(page, RENAMED)).toBeVisible();
  });

  test("deleting a profile for good removes it after the undo window", async ({ page }) => {
    await page.goto("/linguistic/language-profiles");
    await page.getByRole("button", { name: `Edit profile ${RENAMED}` }).click();
    await page.getByRole("button", { name: `Delete profile ${RENAMED}` }).click();

    await expect(page.getByText(`Deleted profile ${RENAMED}`)).toBeVisible();
    await expect(page.getByText(`Deleted profile ${RENAMED}`)).toHaveCount(0, { timeout: 15_000 });
    await expect(profileRow(page, RENAMED)).toHaveCount(0);
  });
});
