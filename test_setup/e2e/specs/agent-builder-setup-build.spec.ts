import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

test.describe("/agent-builder/setup/build", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e021");
  });

  test("the page loads and shows its heading and the new-agent state", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/build");
    await expect(page.getByRole("heading", { name: "Build with AI", exact: true })).toBeVisible();
    await expect(page.getByText("Describe your agent, shape the cards, and test it before saving.")).toBeVisible();
    await expect(page.getByText("Not saved yet")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("first-run state offers example ideas, and Build cards is off until an idea is typed", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/build");
    await expect(page.getByRole("button", { name: "A patient maths tutor for teenagers" })).toBeVisible();
    await expect(page.getByRole("button", { name: "A blunt editor who cuts my writing down" })).toBeVisible();
    await expect(page.getByRole("button", { name: "An interviewer who helps me practise for job interviews" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Build cards" })).toBeDisabled();

    // Picking an example only fills the idea box. It does not call the AI.
    await page.getByRole("button", { name: "A patient maths tutor for teenagers" }).click();
    await expect(page.getByLabel("What should your agent be?")).toHaveValue("A patient maths tutor for teenagers");
    await expect(page.getByRole("button", { name: "Build cards" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("shows the six cards, starter questions, and name fields, and hides the admin-only sharing choice", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/build");
    for (const title of ["Who it is", "Goal", "Voice", "Rules", "Never", "Examples"]) {
      await expect(page.getByLabel(title, { exact: true })).toBeVisible();
    }
    await expect(page.getByLabel("Starter questions")).toBeVisible();
    await expect(page.getByLabel("Name")).toBeVisible();
    await expect(page.getByLabel("Short description")).toBeVisible();
    await expect(page.getByLabel("Who can use it")).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("a card can be locked and unlocked by hand, and its AI controls are set up but not run", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/build");
    const lock = page.getByRole("button", { name: "Lock Who it is against AI changes" });
    await expect(lock).toHaveAttribute("aria-pressed", "false");
    await lock.click();
    await expect(lock).toHaveAttribute("aria-pressed", "true");
    // Open the card's "Change with AI" panel (opening it sends nothing) to read the locked message.
    await page.getByText("Change with AI").first().click();
    await expect(page.getByText("Unlock this card to change it with AI.")).toBeVisible();
    await lock.click();
    await expect(lock).toHaveAttribute("aria-pressed", "false");

    // Not clicked: "Write it" and "Apply" send a prompt to the AI model. Only check they exist.
    await expect(page.getByRole("button", { name: "Write it" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("typing a name and a card, then creating an agent with no cards, shows the validation message and saves nothing", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/agent-builder/setup/build");
    await page.getByLabel("Name").fill("Fake Maths Helper");
    await page.getByLabel("Short description").fill("A made-up tutor for testing");
    await page.getByRole("button", { name: "Create agent" }).click();
    const alert = page.locator("p[role='alert']");
    await expect(alert).toHaveText("Fill in at least one card.");
    await expect(page.getByText("Unsaved changes")).toBeVisible();

    await page.getByLabel("Who it is", { exact: true }).fill("You are a patient maths tutor for fake students.");
    await expect(page.getByLabel("Who it is", { exact: true })).toHaveValue("You are a patient maths tutor for fake students.");
    await expect(alert).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the Test tab opens the test panel, which starts empty and is not sent", async ({ page }) => {
    const problems = watchPage(page);
    // Desktop layout: the test panel is always visible beside the cards, so use the mobile tab bar only at small widths.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/agent-builder/setup/build");
    await page.getByRole("button", { name: "Test", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Test this draft" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Test conversation" })).toContainText("Write instructions to start testing.");
    await expect(page.getByRole("button", { name: "Send test message" })).toBeDisabled();
    await expectHealthy(page, problems);
  });
});
