import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/** The page opens on the saved-session list. "New session" opens the chat and its scene form. */
async function openRoleplay(page: Page): Promise<void> {
  await page.goto("/linguistic/roleplay");
  await page.getByRole("button", { name: "New session" }).first().click();
}


// The seeded account has no chosen language pair, so Send only shows the pair notice (no model call).
// The AI scene generator, the persona AI draft and Send with a pair are shown but not clicked.
test.describe("/linguistic/roleplay", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e218");
  });

  test("the page loads and shows its heading and scene controls", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await expect(page.getByRole("heading", { name: "Roleplay Chat" }).first()).toBeVisible();
    await expect(page.getByLabel("Scene", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Surprise me" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Manage my personas" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the first-run state invites the learner to speak first, with example scenes", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await expect(page.getByText("You speak first")).toBeVisible();
    await expect(page.getByRole("button", { name: "Doctor's appointment" }).first()).toBeVisible();
    await expect(page.getByLabel("Your message")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("picking an everyday scene loads its character into the form", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await page.getByLabel("Scene", { exact: true }).click();
    await page.getByRole("option", { name: "Asking for directions" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Loaded “Asking for directions”." })).toBeVisible();
    await expect(page.getByLabel("Who you are talking to")).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("Surprise me loads a scene without calling the model", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await page.getByRole("button", { name: "Surprise me" }).click();
    await expect(page.getByRole("status").filter({ hasText: /^Loaded “.+”\.$/ })).toBeVisible();
    await expect(page.getByLabel("Who you are talking to")).not.toHaveValue("");
    await expectHealthy(page, problems);
  });

  test("without a language pair, Send keeps the typed line in the box", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await expect(page.getByText("Choose a language pair before using this tool.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Choose a pair" })).toHaveAttribute("href", "/linguistic");
    await page.getByLabel("Your message").fill("Bonjour, je voudrais un café.");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Choose a language pair first. Your message is still in the box." })).toBeVisible();
    await expect(page.getByLabel("Your message")).toHaveValue("Bonjour, je voudrais un café.");
    await expectHealthy(page, problems);
  });

  test("the AI scene generator is shown and enabled but not used", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    // The AI describe box sits behind a disclosure; open it first. Not clicked: these call the AI model.
    await page.getByText("Describe your own with AI").click();
    await expect(page.getByRole("button", { name: "Create scene with AI" })).toBeEnabled();
    await expect(page.getByLabel("Or describe your own (optional)")).toBeVisible();
    await expect(page.getByLabel("Your level", { exact: true })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("a saved persona can be created, appears in the scene list, and is deleted", async ({ page }) => {
    const problems = watchPage(page);
    await openRoleplay(page);
    await page.getByRole("link", { name: "Manage my personas" }).click();
    await expect(page).toHaveURL(/\/linguistic\/roleplay\/roles$/);
    await expect(page.getByRole("heading", { name: "My roleplay personas" })).toBeVisible();
    await expect(page.getByText("No personas saved yet")).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("Quiet neighbour");
    await page.getByLabel("Who is this character?").fill("You are a quiet neighbour who likes to chat about the weather.");
    await page.getByRole("button", { name: "Save persona" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved “Quiet neighbour”." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete Quiet neighbour" })).toBeVisible();

    await openRoleplay(page);
    await page.getByLabel("Scene", { exact: true }).click();
    await expect(page.getByRole("option", { name: "Quiet neighbour" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.goto("/linguistic/roleplay/roles");
    await page.getByRole("button", { name: "Delete Quiet neighbour" }).click();
    await page.getByRole("button", { name: "Confirm: delete Quiet neighbour" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Deleted “Quiet neighbour”." })).toBeVisible();
    await expect(page.getByText("No personas saved yet")).toBeVisible();
    await expectHealthy(page, problems);
  });
});
