import { expect, test, type Page } from "@playwright/test";
import { expectHealthy, watchPage } from "../support/health";
import { signIn } from "../support/session";

/**
 * Deletes every session on this fake QA account, so each run starts from the empty state.
 * Only this spec's own account is touched. Delete uses the page's confirm(), which is accepted here.
 */
async function clearSessions(page: Page): Promise<void> {
  await page.goto("/general/live-transcription");
  await expect(page.getByRole("heading", { name: "Live Transcription", level: 1 })).toBeVisible();
  const list = page.getByRole("list", { name: "Sessions" });
  const deleteButtons = list.getByRole("button", { name: /^Delete / });
  // Titles can repeat (two sessions in the same minute), so count the buttons, not the names.
  for (;;) {
    const before = await deleteButtons.count();
    if (before === 0) break;
    page.once("dialog", (dialog) => void dialog.accept());
    await deleteButtons.first().click();
    await expect.poll(() => deleteButtons.count(), { timeout: 15_000 }).toBe(before - 1);
  }
}

test.describe("/general/live-transcription", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "qa142");
    await clearSessions(page);
  });

  test("the page loads, shows its heading and the session area", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await expect(page.getByRole("heading", { name: "Live Transcription", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "New session" }).first()).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("the setup notice points to AI Settings, or Record is ready to use", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    // The Record button only appears inside a selected session, so open one first.
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByLabel("Session name")).toBeVisible();
    const notice = page.getByText("Transcription needs a base URL, model and API key.");
    const record = page.getByRole("button", { name: "Record", exact: true });
    await expect(record).toBeVisible();
    // Either transcription is not set up (notice + link) or it is set up (Record is enabled).
    // Recording is never started here: the microphone is not available in this sandbox.
    if (await notice.isVisible()) {
      await expect(page.getByRole("link", { name: "Open AI Settings" })).toHaveAttribute("href", "/settings/ai");
      await expect(record).toBeDisabled();
    } else {
      await expect(record).toBeEnabled();
    }
    await expectHealthy(page, problems);
  });

  test("with no session open, the empty state offers Record, and a disabled Record says why", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    // The empty state only shows for an account with no saved sessions. The QA account keeps sessions between runs.
    const hasSessions = await page.getByRole("list", { name: "Sessions" }).isVisible().catch(() => false);
    test.skip(hasSessions, "This account already has sessions, so the empty state is not shown");
    await expect(page.getByRole("heading", { name: "Start your first recording" })).toBeVisible();
    await expect(page.getByText("Example, not your data")).toBeVisible();
    const record = page.getByRole("button", { name: "Record", exact: true });
    await expect(record).toBeVisible();
    if (await record.isDisabled()) {
      // Not set up: the reason is linked to the button, so a screen reader hears it too.
      await expect(record).toHaveAccessibleDescription(/AI Settings|Loading your sessions/);
    }
    await expectHealthy(page, problems);
  });

  test("New session creates a session with an empty transcript and a Session name field", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await page.getByRole("button", { name: "New session" }).first().click();
    await expect(page.getByLabel("Session name")).toHaveValue(/^Session /);
    await expect(page.getByRole("list", { name: "Sessions" })).toBeVisible();
    await expect(page.getByText("Press Record and say something like")).toBeVisible();
    await expect(page.getByText("Record some speech first.")).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("renaming a session shows its new name in the session list", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await page.getByRole("button", { name: "New session" }).first().click();
    const nameField = page.getByLabel("Session name");
    await expect(nameField).toBeVisible();
    const name = `Q3 planning ${Date.now()}`;
    await nameField.fill(name);
    await nameField.press("Enter");
    await expect(page.getByRole("list", { name: "Sessions" }).getByText(name)).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("pressing Record without microphone permission shows the permission message and does not record", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await page.getByRole("button", { name: "New session" }).first().click();
    const record = page.getByRole("button", { name: "Record", exact: true });
    await expect(page.getByLabel("Session name")).toBeVisible();
    // Microphone is not available in this sandbox and no permission is granted, so no audio is captured.
    test.skip(!(await record.isEnabled()), "Transcription is not set up, so Record is disabled");
    await record.click();
    await expect(
      page.getByRole("alert").filter({
        hasText: /Microphone access is blocked|could not be opened|No microphone was found|Could not start the microphone|only allows the microphone|cannot record audio/,
      }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
    await expect(record).toBeVisible();
    await expectHealthy(page, problems);
  });

  test("Generate notes is shown but disabled until there is speech", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await page.getByRole("button", { name: "New session" }).first().click();
    // Not clicked: pressing it sends the transcript to an AI model.
    const generate = page.getByRole("button", { name: "Generate notes" });
    await expect(generate).toBeVisible();
    await expect(generate).toBeDisabled();
    await expectHealthy(page, problems);
  });

  test("deleting a session asks first, and cancelling keeps it", async ({ page }) => {
    const problems = watchPage(page);
    await page.goto("/general/live-transcription");
    await page.getByRole("button", { name: "New session" }).first().click();
    // Unique name: the seeded account keeps sessions between runs.
    const name = `Keep me ${Date.now()}`;
    await page.getByLabel("Session name").fill(name);
    await page.getByLabel("Session name").press("Enter");
    const list = page.getByRole("list", { name: "Sessions" });
    await expect(list.getByText(name)).toBeVisible();

    let dialogMessage = "";
    page.once("dialog", async (dialog) => {
      dialogMessage = dialog.message();
      await dialog.dismiss();
    });
    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await expect.poll(() => dialogMessage).toContain(`Delete "${name}"`);
    await expect(list.getByText(name)).toBeVisible();
    await expectHealthy(page, problems);
  });
});
