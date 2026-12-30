import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** Opens the page and starts a new moment, so the setup card is shown. No model is called. */
async function openSetup(page: Page): Promise<void> {
  await page.goto("/communicate/flattery-trainer");
  const newSession = page.getByRole("button", { name: "New session" }).first();
  await expect(newSession).toBeVisible({ timeout: 20_000 });
  await newSession.click();
  await expect(page.getByRole("button", { name: "Start the conversation" })).toBeVisible({ timeout: 20_000 });
}

test.describe("/communicate/flattery-trainer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e054");
  });

  test("the page loads and shows its heading", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/flattery-trainer");
    await expect(page.getByRole("heading", { name: "Flattery Trainer", exact: true }).first()).toBeVisible({ timeout: 20_000 });
    await expectHealthy(page, problems);
  });

  test("the page opens on the list of moment sessions", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/communicate/flattery-trainer");
    await expect(page.getByRole("heading", { name: "Your moment sessions" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeEnabled();
    await expectHealthy(page, problems);
  });

  test("a new moment shows the setup card with its choices and start button", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    await expect(page.getByText("Who are you talking to?", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Someone you just met", exact: true })).toBeVisible();
    await expect(page.getByText("How do they take praise?", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hard: suspects flattery", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start the conversation" })).toBeEnabled();
    await expect(page.getByText("What you type here and in the chat is sent to your AI model.")).toBeVisible();
    await expect(page.getByText(/chat for up to 6 lines, then get coaching/)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("choosing who to talk to and how hard they are updates the selection", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    const friend = page.getByRole("button", { name: "Friend", exact: true });
    await friend.click();
    await expect(friend).toHaveAttribute("aria-pressed", "true");
    const hard = page.getByRole("button", { name: "Hard: suspects flattery", exact: true });
    await hard.click();
    await expect(hard).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Teammate", exact: true })).toHaveAttribute("aria-pressed", "false");
    await expectHealthy(page, problems);
  });

  test("a real moment typed in the setup card keeps the text in the box", async ({ page }) => {
    const problems = watchPage(page);
    await openSetup(page);
    const moment = "The fake camping trip planner kept everyone on schedule without fuss.";
    const box = page.getByLabel("A real moment (optional)");
    await box.fill(moment);
    await expect(box).toHaveValue(moment);
    await expectHealthy(page, problems);
  });
});
