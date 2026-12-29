import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/settings/account", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e290");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/account");
    await expect(page.getByRole("heading", { name: "Account", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("settings tabs are shown and switch pages", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/account");
    const nav = page.getByRole("navigation", { name: "Settings" });
    await expect(nav.getByRole("link", { name: "Account" })).toHaveAttribute("aria-current", "page");

    await nav.getByRole("link", { name: "AI and speech" }).click();
    await expect(page).toHaveURL(/\/settings\/ai/);
    await expect(page.getByRole("heading").first()).toBeVisible();

    await nav.getByRole("link", { name: "Quest mode" }).click();
    await expect(page).toHaveURL(/\/settings\/quest/);
    await expect(page.getByRole("heading").first()).toBeVisible();

    await nav.getByRole("link", { name: "Account" }).click();
    await expect(page).toHaveURL(/\/settings\/account/);
    await expect(page.getByRole("heading", { name: "Account", level: 1 })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("profile shows the signed-in username and roles", async ({ page }) => {
    await page.goto("/settings/account");
    const profile = page.getByRole("region", { name: "Profile" });
    await expect(profile.getByText("Username")).toBeVisible();
    await expect(profile.getByText("e2e290", { exact: true })).toBeVisible();
    await expect(profile.getByText("Email")).toBeVisible();
    await expect(profile.getByText("Roles")).toBeVisible();
    await expect(profile.getByText("Ask an admin if you need access to the Admin area.")).toBeVisible();
  });

  test("password form rejects an empty current password and a weak new password", async ({ page }) => {
    await page.goto("/settings/account");
    const section = page.getByRole("region", { name: "Password" });
    await expect(section.getByText("Changing it signs you out on your other devices.")).toBeVisible();

    await section.getByRole("button", { name: "Change password" }).click();
    await expect(section.getByText("Enter your current password.")).toBeVisible();

    await section.getByLabel("Current password").fill("not-used-here");
    await section.getByLabel("New password").fill("weak");
    await section.getByRole("button", { name: "Change password" }).click();
    await expect(section.getByText(/Password needs:/)).toBeVisible();
    await expect(section.getByText("Password changed.")).toHaveCount(0);
  });

  test("password rules update live as the new password is typed", async ({ page }) => {
    await page.goto("/settings/account");
    const section = page.getByRole("region", { name: "Password" });
    const newPassword = section.getByLabel("New password");
    const rules = section.getByRole("list");
    await expect(rules.getByText("At least 8 characters")).toBeVisible();
    await expect(rules.getByText("(not met)").first()).toBeVisible();

    await newPassword.fill("Abcdefg1!");
    await expect(rules.getByText("(met)")).toHaveCount(5);
  });

  test("sign out other devices asks for confirmation and can be cancelled", async ({ page }) => {
    await page.goto("/settings/account");
    const section = page.getByRole("region", { name: "Sessions" });
    await section.getByRole("button", { name: "Sign out other devices" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Sign out other devices?" });
    await expect(dialog.getByText("They will need your password to get back in.")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText("Other devices are signed out.")).toHaveCount(0);
  });

  test("appearance options are shown and a theme can be picked", async ({ page }) => {
    await page.goto("/settings/account");
    const group = page.getByRole("group", { name: "Appearance" });
    await expect(group.getByLabel("Match device")).toBeVisible();
    await expect(group.getByLabel("Light")).toBeVisible();
    await expect(group.getByLabel("Dark")).toBeVisible();

    await group.getByLabel("Dark").check();
    await expect(group.getByLabel("Dark")).toBeChecked();
    await group.getByLabel("Match device").check();
    await expect(group.getByLabel("Match device")).toBeChecked();
  });
});
