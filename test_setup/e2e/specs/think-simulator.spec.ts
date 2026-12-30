import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

// Fake subject name only. The simulator needs an active master subject, or it shows "Choose a master subject".
const SUBJECT = "E2E Sample Subject Simulator";

/** Adds the fake subject on the Learn page if needed and selects it. Does not call any model. */
async function ensureActiveSubject(page: Page): Promise<void> {
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learn", level: 1 })).toBeVisible();
  let card = page.getByRole("listitem").filter({ hasText: SUBJECT });
  if ((await card.count()) === 0) {
    await page.locator("#main-content").getByRole("button", { name: "Add subject" }).click();
    await expect(page.getByRole("heading", { name: "Add master subject" })).toBeVisible();
    await page.getByLabel("Name").fill(SUBJECT);
    // exact: the Next.js dev-tools logo button also contains "Next" in its name.
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
    await page.getByRole("button", { name: "Skip and add" }).click();
    card = page.getByRole("listitem").filter({ hasText: SUBJECT });
    await expect(card.getByRole("heading", { name: SUBJECT })).toBeVisible();
  }
  await card.getByRole("button", { name: /Select and continue|Open dashboard/ }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe("/think/simulator", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e332");
    await ensureActiveSubject(page);
  });

  test("the page loads and shows its heading and built-in simulators", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/simulator");
    await expect(page.getByRole("heading", { name: "Virtual Simulator" })).toBeVisible();
    await expect(page.getByText("The environment is AI-generated", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start a session: Kubernetes cluster" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Start a session: Linux server" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "Start a session: Docker host" })).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("difficulty choice changes the help text", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/simulator");
    await expect(page.getByRole("heading", { name: "Virtual Simulator" })).toBeVisible();
    await page.getByText("hard", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "hard" })).toBeChecked();
    await expect(page.getByText("Something is broken and you only get the symptoms.")).toBeVisible();
    await page.getByText("easy", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "easy" })).toBeChecked();
    await expect(page.getByText("One step, and the goal names what to change.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("create form: example fills the description and Draft unlocks at 10 characters (not clicked)", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/simulator");
    await page.getByRole("button", { name: "Create your own" }).click();
    const section = page.getByRole("region", { name: "Create a simulator" });
    await expect(section.getByRole("heading", { name: "Create a simulator" })).toBeVisible();
    const draft = section.getByRole("button", { name: "Draft simulator" });
    await expect(draft).toBeDisabled();
    await section.getByRole("button", { name: "Angry customer" }).click();
    const description = section.getByLabel("Describe the environment");
    await expect(description).toHaveValue(/support desk for a software subscription/);
    await expect(draft).toBeEnabled();
    await expect(section.getByText("Your description and name are sent to an AI model", { exact: false })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("create form: Close asks for a second tap once text is typed, then returns to the list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/simulator");
    await page.getByRole("button", { name: "Create your own" }).click();
    const section = page.getByRole("region", { name: "Create a simulator" });
    await section.getByLabel("Describe the environment").fill("A village bakery at dawn. I am the baker on shift.");
    await section.getByRole("button", { name: "Close" }).click();
    await expect(section.getByRole("button", { name: "Tap again to discard this simulator draft" })).toBeVisible();
    await section.getByRole("button", { name: "Tap again to discard this simulator draft" }).click();
    await expect(page.getByRole("region", { name: "Create a simulator" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Create your own" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the simulator list shows the Start a new session controls", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/think/simulator");
    await expect(page.getByRole("region", { name: "Simulators" })).toBeVisible();
    await expect(page.getByText("Start a new session")).toBeVisible();
    await expect(page.getByRole("radio", { name: "easy" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "medium" })).toBeVisible();
    await expect(page.getByText("One step, and the goal names what to change.")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
