import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /login is signed-out only, so no beforeEach sign-in here: a signed-in visitor is redirected away.
test.describe("/login", () => {
  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("shows the username, password, sign-in button, register link and forgot-password help", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Username")).toBeEnabled();
    await expect(page.getByLabel("Password", { exact: true })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
    await expect(page.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/register");
    await page.getByText("Forgot your password?").click();
    await expect(page.getByText("This app does not send email.", { exact: false })).toBeVisible();
  });

  test("the password show/hide button toggles the field type", async ({ page }) => {
    await page.goto("/login");
    const password = page.getByLabel("Password", { exact: true });
    const toggle = page.getByRole("button", { name: "Show password" });
    await expect(password).toHaveAttribute("type", "password");
    await toggle.click();
    await expect(page.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
    await expect(password).toHaveAttribute("type", "text");
  });

  test("a wrong password shows the generic error and keeps the username", async ({ page }) => {
    // Uses an invented username that is not a seeded account, so no real or test account gets locked.
    const problems = watchPage(page);
    await page.goto("/login");
    await page.getByLabel("Username").fill("e2e-no-such-user-login");
    await page.getByLabel("Password", { exact: true }).fill("Wrong-Fake-Pass-0000!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Wrong username or password.")).toBeVisible();
    await expect(page.getByLabel("Username")).toHaveValue("e2e-no-such-user-login");
    await expectHealthy(page, problems);
  });

  test("the signed-out notice shows when the page is opened with a reason", async ({ page }) => {
    await page.goto("/login?reason=signed-out");
    await expect(page.getByText("You are signed out.")).toBeVisible();
  });

  test("signing in with the fake account leaves the login page", async ({ page }) => {
    const problems = watchPage(page);
    await signIn(page, "e2e229");
    await expect(page).not.toHaveURL(/\/login/);
    // A signed-in visitor who opens /login again is sent on, not shown the form.
    await page.goto("/login");
    await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
    await expectHealthy(page, problems);
  });
});
