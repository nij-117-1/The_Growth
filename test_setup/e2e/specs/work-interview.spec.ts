import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake account only. The Interview Simulator is a session picker: the list opens first, then "New session"
// opens the setup form. "Start interview" is checked for visibility and enabled state but never clicked,
// because it sends the answers to an AI model. Answer, review and report steps need a model, so they are not exercised.

test.describe("/work/interview", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e353");
  });

  test("the page loads and shows its heading and the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/interview");
    await expect(page.getByRole("heading", { name: "Interview Simulator", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Your interview sessions" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("New session opens the setup form with its fields and an enabled start button", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/interview");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByLabel("Job you are interviewing for", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Your experience", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Your skills", { exact: true })).toBeVisible();
    await expect(page.getByText("Level", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Interview type", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Start interview" })).toBeEnabled();
    await expect(page.getByText("An AI model receives these details and your answers", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the empty state shows before any interview is started", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/interview");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByText("Your interview appears here", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("This is an example, not your data.", { exact: false })).toBeVisible();
    await expect(page.getByText("Example", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("typing a job role keeps the text in the field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/interview");
    await page.getByRole("button", { name: "New session" }).first().click();
    const role = page.getByLabel("Job you are interviewing for", { exact: true });
    await expect(role).toBeVisible({ timeout: 20_000 });
    await role.fill("Junior Data Analyst (test)");
    await expect(role).toHaveValue("Junior Data Analyst (test)");
    await expectHealthy(page, problems);
  });

  test("a saved candidate profile can be created and fills the background fields", async ({ page }) => {
    const problems = watchPage(page);
    const name = `Test Candidate ${Date.now()}`;
    await page.goto("/work/interview");
    await page.getByRole("button", { name: "New session" }).first().click();
    await page.getByText("Saved candidates and scores", { exact: false }).click();
    await page.getByRole("button", { name: "New profile" }).click();
    await page.getByLabel("Profile name", { exact: true }).fill(name);
    await page.getByLabel("Experience", { exact: true }).fill("2 years analytics, built a reporting dashboard");
    await page.getByLabel("Skills", { exact: true }).fill("SQL, Python, Excel");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Selected", { exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByLabel("Your experience", { exact: true })).toHaveValue("2 years analytics, built a reporting dashboard");
    await expect(page.getByLabel("Your skills", { exact: true })).toHaveValue("SQL, Python, Excel");
    await expectHealthy(page, problems);
  });

  test("an unknown application id opens the page without a practice banner", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/work/interview?application=no-such-application");
    await expect(page.getByRole("heading", { name: "Interview Simulator", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Practise again for", { exact: false })).toHaveCount(0);
    await expectHealthy(page, problems);
  });
});
