import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// /register is signed-out only: a signed-in visitor is redirected to /dashboard. So no beforeEach sign-in here.
// Account creation is not submitted (captcha must be typed and the account would stay inactive until an admin approves it).
const FREE_NAME = "e2e-new-learner-7741";

test.describe("/register", () => {
  test("the page loads and shows its heading and form", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Create an account" })).toBeVisible();
    await expect(page.getByText("An admin must activate your account before you can sign in.")).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("the username check says whether a name is taken or free", async ({ page }) => {
    await page.goto("/register");
    const status = page.locator("#username-status");
    await expect(status).toHaveText("2 to 32 letters, numbers, dots, dashes or underscores.");

    // A seeded account name is taken.
    await page.getByLabel("Username").fill("e2e274");
    await expect(status).toHaveText("Username is already taken.", { timeout: 10_000 });

    // An invented name is free.
    await page.getByLabel("Username").fill(FREE_NAME);
    await expect(status).toHaveText("Username is available.", { timeout: 10_000 });
  });

  test("the password rules tick off as the password is typed", async ({ page }) => {
    await page.goto("/register");
    // Each rule is a list item whose screen-reader text says "(met)" or "(not met)".
    const rule = (label: string) => page.locator("#password-rules li").filter({ hasText: label });
    await expect(rule("One special character")).toContainText("(not met)");
    await page.getByLabel("Password", { exact: true }).fill("Abcdefg1!");
    await expect(rule("At least 8 characters")).toContainText("(met)");
    await expect(rule("One special character")).toContainText("(met)");
    await expect(rule("One special character")).toHaveClass(/text-success/);
  });

  test("submitting with an invalid username, email or password shows the error beside the field", async ({ page }) => {
    await page.goto("/register");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Use 2 to 32 letters" })).toBeVisible();

    await page.getByLabel("Username").fill(FREE_NAME);
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Enter a valid email address." })).toBeVisible();

    await page.getByLabel("Email").fill("e2e-new-learner@example.test");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Password needs:" })).toBeVisible();
    // Typed values are kept after an error.
    await expect(page.getByLabel("Username")).toHaveValue(FREE_NAME);
  });

  test("a valid form with no captcha code asks for the code and does not create an account", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Username").fill(FREE_NAME);
    await page.getByLabel("Email").fill("e2e-new-learner@example.test");
    await page.getByLabel("Password", { exact: true }).fill("Fake-Pass-2026!");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Type the code shown in the box." })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "An admin needs to activate" })).toHaveCount(0);
  });

  test("the back link goes to sign in", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });

  test("a signed-in visitor is sent to the dashboard instead of the form", async ({ page }) => {
    await signIn(page, "e2e274");
    await page.goto("/register");
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Create an account" })).toHaveCount(0);
  });
});
