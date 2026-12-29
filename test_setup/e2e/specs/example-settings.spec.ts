import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const USER = "e2e089";

test.describe("/example/settings", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, USER);
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/example/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect(page.getByText("Account details for the signed-in user.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the Account card shows the signed-in username", async ({ page }) => {
    await page.goto("/example/settings");
    const card = page.locator("[data-slot='card']", { hasText: "Account" });
    await expect(card.getByText("Read from the auth guard on the server.")).toBeVisible();
    await expect(page.getByLabel("Username")).toHaveValue(USER);
  });

  test("the Email field is filled in and read-only", async ({ page }) => {
    await page.goto("/example/settings");
    const email = page.getByLabel("Email");
    await expect(email).toBeVisible();
    await expect(email).not.toHaveValue("");
    await expect(email).toHaveAttribute("readonly", "");
    await expect(page.getByLabel("Username")).toHaveAttribute("readonly", "");
  });

  test("the fields cannot be edited", async ({ page }) => {
    await page.goto("/example/settings");
    const username = page.getByLabel("Username");
    const before = await username.inputValue();
    await username.click({ force: true });
    await page.keyboard.type("xyz");
    await expect(username).toHaveValue(before);
  });
});
