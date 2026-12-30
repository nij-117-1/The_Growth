import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const ANNOUNCEMENT = "Fake team notice: the test kitchen closes at 5 pm today.";

test.describe("/admin/settings", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e006a");
  });

  test("the page loads and shows its heading and both settings cards", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "System Settings" }).first()).toBeVisible();
    await expect(page.getByText("Announcement", { exact: true })).toBeVisible();
    await expect(page.getByText("Shared AI key", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the announcement editor disables Publish while empty and counts characters", async ({ page }) => {
    await page.goto("/admin/settings");
    const message = page.getByLabel("Message");
    await message.fill("");
    await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
    await message.fill("Hello");
    await expect(page.getByRole("button", { name: "Publish" })).toBeEnabled();
    await expect(page.getByText("5 / 2000")).toBeVisible();
  });

  test("an admin can publish an announcement, see the preview, and remove it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await page.getByLabel("Message").fill(ANNOUNCEMENT);
    await expect(page.getByText("Preview")).toBeVisible();
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Announcement published.")).toBeVisible();

    // Clean up so the shared dashboard announcement does not stay behind.
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Announcement removed.")).toBeVisible();
    await expect(page.getByLabel("Message")).toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("Live now lines jump to their editors", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await expect(page.getByRole("link", { name: "Edit announcement" })).toHaveAttribute("href", "#announcement-section");
    await expect(page.getByRole("link", { name: "Edit shared AI key" })).toHaveAttribute("href", "#shared-ai");
    await page.getByRole("link", { name: "Edit shared AI key" }).click();
    await expect(page.locator("#shared-ai")).toBeInViewport();
    await expectHealthy(page, problems);
  });

  test("the shared AI key form shows its fields and a Save button, with no key saved yet", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/admin/settings");
    await expect(page.getByLabel("Model name")).toBeVisible();
    await expect(page.getByLabel("Base URL (optional)")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "API key" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Remove key" })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
