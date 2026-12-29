import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/settings", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e289");
  });

  test("the page loads, redirects to Account and shows the three settings tabs", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/settings\/account$/);
    await expect(page.getByRole("heading", { name: "Account", exact: true })).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "Settings" });
    await expect(tabs.getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("link", { name: "AI and speech" })).toBeVisible();
    await expect(tabs.getByRole("link", { name: "Quest mode" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("each settings tab opens and shows its content", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/account");
    const tabs = page.getByRole("navigation", { name: "Settings" });

    await tabs.getByRole("link", { name: "AI and speech" }).click();
    await expect(page).toHaveURL(/\/settings\/ai$/);
    await expect(page.getByRole("heading", { name: "AI Settings", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Model profiles", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Speech", exact: true })).toBeVisible();
    await expect(tabs.getByRole("link", { name: "AI and speech" })).toHaveAttribute("aria-current", "page");

    await tabs.getByRole("link", { name: "Quest mode" }).click();
    await expect(page).toHaveURL(/\/settings\/quest$/);
    await expect(page.getByRole("heading", { name: "Quest mode", exact: true })).toBeVisible();
    await expect(page.getByRole("switch", { name: "Quest system" })).toBeVisible();

    await tabs.getByRole("link", { name: "Account" }).click();
    await expect(page).toHaveURL(/\/settings\/account$/);
    await expect(page.getByRole("heading", { name: "Profile", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("account shows the signed-in user's own username and the password form validates", async ({ page }) => {
    await page.goto("/settings/account");
    const profile = page.locator("section", { has: page.getByRole("heading", { name: "Profile", exact: true }) });
    await expect(profile.getByText("e2e289", { exact: true })).toBeVisible();
    await expect(profile.getByText("e2e001", { exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("Enter your current password.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out other devices" })).toBeEnabled();
  });

  test("appearance switches the theme to dark and back", async ({ page }) => {
    await page.goto("/settings/account");
    const dark = page.getByRole("radio", { name: "Dark" });
    await dark.check();
    await expect(dark).toBeChecked();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("radio", { name: "Light" }).check();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("AI settings: add a model profile with fake details and see it listed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/ai");
    const empty = page.getByText("No model profiles yet.", { exact: false });
    const addButton = page.getByRole("button", { name: "Add profile" });
    await expect(addButton).toBeVisible();
    await expect(addButton).toBeEnabled();
    // An empty account shows the first-run hint; a used account may already have profiles.
    if (await empty.count()) await expect(empty.first()).toBeVisible();

    await addButton.click();
    const dialog = page.getByRole("dialog", { name: "Add model profile" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Profile name").fill("Fake Test Profile");
    await dialog.getByLabel("Model name").fill("fake-model-1");
    await dialog.getByRole("textbox", { name: "API key" }).fill("sk-fake-test-key-000");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText("Fake Test Profile", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete Fake Test Profile" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Speech", exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("quest mode: turning the Quest system on unlocks the interface switch", async ({ page }) => {
    await page.goto("/settings/quest");
    const system = page.getByRole("switch", { name: "Quest system" });
    const ui = page.getByRole("switch", { name: "Quest interface" });
    const initial = await system.getAttribute("aria-checked");
    if (initial === "true") await system.click();
    await expect(system).toHaveAttribute("aria-checked", "false");
    await expect(ui).toBeDisabled();
    await expect(page.getByText("Turn on the Quest system first.", { exact: false })).toBeVisible();

    await system.click();
    await expect(system).toHaveAttribute("aria-checked", "true");
    await expect(ui).toBeEnabled();
  });
});
