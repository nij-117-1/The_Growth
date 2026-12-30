import { expect, test } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

const PROFILE_NAME = "E2E Fake Profile";
const MODEL_NAME = "fake-model-e2e";
const FAKE_KEY = "sk-fake-e2e-not-a-real-key";

test.describe("/settings/ai", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page, "e2e291");
  });

  test("the page loads and shows its heading and both sections", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/ai");
    await expect(page.getByRole("heading", { name: "AI Settings", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Model profiles" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Speech" })).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the add-profile dialog shows its fields and keeps Save disabled until name and model are filled", async ({ page }) => {
    await page.goto("/settings/ai");
    await page.getByRole("button", { name: "Add profile" }).click();
    const dialog = page.getByRole("dialog", { name: "Add model profile" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Model type")).toContainText("Complex");
    await expect(dialog.getByLabel("Profile name")).toBeVisible();
    await expect(dialog.getByLabel("Model name")).toBeVisible();
    await expect(dialog.getByLabel("Base URL (optional)")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "API key", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Show API key" })).toBeVisible();
    const save = dialog.getByRole("button", { name: "Save" });
    await expect(save).toBeDisabled();
    await dialog.getByLabel("Profile name").fill(PROFILE_NAME);
    await expect(save).toBeDisabled();
    await dialog.getByLabel("Model name").fill(MODEL_NAME);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText("API key is required.")).toBeVisible();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("a fake profile can be added, shows on the page, and is deleted again", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/ai");
    await page.getByRole("button", { name: "Add profile" }).click();
    const dialog = page.getByRole("dialog", { name: "Add model profile" });
    await dialog.getByLabel("Profile name").fill(PROFILE_NAME);
    await dialog.getByLabel("Model name").fill(MODEL_NAME);
    await dialog.getByRole("textbox", { name: "API key", exact: true }).fill(FAKE_KEY);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Profile added.")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: PROFILE_NAME })).toBeVisible();
    await expect(page.getByText(MODEL_NAME, { exact: true })).toBeVisible();
    await expect(page.getByText("Key saved", { exact: true })).toBeVisible();
    await expect(page.getByText(FAKE_KEY)).toHaveCount(0);

    // Clean up so the seeded account is left as it was.
    page.once("dialog", (confirm) => void confirm.accept());
    await page.getByRole("button", { name: `Delete ${PROFILE_NAME}` }).click();
    await expect(page.getByText("Profile deleted.")).toBeVisible();
    await expect(page.getByRole("heading", { name: PROFILE_NAME })).toHaveCount(0);
    await expectHealthy(page, problems);
  });

  test("the speech section shows text-to-speech and transcription cards with their fields and Save buttons", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/ai");
    // Speech is a collapsed section until it is configured, so open it first.
    const speech = page.locator("details", { has: page.getByRole("heading", { name: "Speech" }) });
    if (!(await speech.evaluate((el) => (el as HTMLDetailsElement).open))) await speech.locator("summary").click();
    await expect(page.getByText("Text to speech", { exact: true })).toBeVisible();
    await expect(page.getByText("Transcription", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Voice")).toBeVisible();
    await expect(page.getByLabel("Model", { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel("Base URL").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveCount(2);
    await expectHealthy(page, problems);
  });

  test("the empty state tells the user there are no profiles yet, with the default models unset", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/settings/ai");
    await expect(page.getByText("No model profiles yet.")).toBeVisible();
    const defaults = page.getByLabel("Default models");
    await expect(defaults).toContainText("Default light: not set");
    await expect(defaults).toContainText("Default complex: not set");
    await expectHealthy(page, problems);
  });
});
